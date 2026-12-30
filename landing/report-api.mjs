import crypto from 'node:crypto';

const REPORT_BODY_LIMIT = 8192;
const MAX_STORED_REPORTS = 500;

export const REPORT_CATEGORIES = new Set(['bug', 'content', 'audio', 'account', 'suggestion', 'other']);
export const REPORT_STATUSES = new Set(['open', 'in_progress', 'resolved', 'dismissed']);
export const REPORT_PRIORITIES = new Set(['normal', 'high', 'urgent']);

function respond(response, status, body, headers = {}, method = 'GET') {
  if (response.destroyed || response.writableEnded) return;
  const text = JSON.stringify(body);
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(text),
    'Cache-Control': 'no-store',
    ...headers,
  });
  response.end(method === 'HEAD' ? undefined : text);
}

function cleanSingleLine(value, maxLen) {
  return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function cleanMultiline(value, maxLen) {
  return String(value ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
    .trim()
    .slice(0, maxLen);
}

function normalizeCategory(raw) {
  const val = String(raw || 'bug').trim().toLowerCase();
  return REPORT_CATEGORIES.has(val) ? val : 'other';
}

function normalizeStatus(raw) {
  const val = String(raw || 'open').trim().toLowerCase();
  return REPORT_STATUSES.has(val) ? val : 'open';
}

function normalizePriority(raw) {
  const val = String(raw || 'normal').trim().toLowerCase();
  return REPORT_PRIORITIES.has(val) ? val : 'normal';
}

function ensureReportsArray(store) {
  if (!Array.isArray(store.data.reports)) store.data.reports = [];
  return store.data.reports;
}

function sanitizeCsvCell(value) {
  let text = String(value ?? '').replace(/[\r\n]+/g, ' ');
  if (/^[=+\-@\t]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

function toReportsCsv(reports) {
  const head = 'id,created_at,status,priority,category,reporter_name,reporter_email,page_context,subject,message,admin_note,handled_by';
  const rows = reports.map(r => [
    r.id,
    r.createdAt,
    r.status,
    r.priority,
    r.category,
    r.userName,
    r.userEmail,
    r.pageContext,
    r.subject,
    r.message,
    r.adminNote,
    r.handledBy,
  ].map(sanitizeCsvCell).join(','));
  return `${head}\n${rows.join('\n')}\n`;
}

function formatPublicReport(r) {
  return {
    id: r.id,
    category: r.category,
    subject: r.subject,
    message: r.message,
    pageContext: r.pageContext || '',
    status: r.status,
    adminNote: r.adminNote || '',
    handledBy: r.handledBy || '',
    createdAt: r.createdAt || '',
    updatedAt: r.updatedAt || '',
    resolvedAt: r.resolvedAt || '',
  };
}

function formatAdminReport(r) {
  return {
    ...formatPublicReport(r),
    priority: r.priority || 'normal',
    userId: r.userId || '',
    userName: r.userName || 'Penjelajah',
    userEmail: r.userEmail || '',
    deviceInfo: r.deviceInfo || '',
  };
}

export function summarizeReports(reportsList) {
  const list = Array.isArray(reportsList) ? reportsList : [];
  let open = 0;
  let inProgress = 0;
  let resolved = 0;
  let dismissed = 0;
  for (const r of list) {
    if (!r) continue;
    if (r.status === 'open') open += 1;
    else if (r.status === 'in_progress') inProgress += 1;
    else if (r.status === 'resolved') resolved += 1;
    else if (r.status === 'dismissed') dismissed += 1;
  }
  const recent = list
    .filter(Boolean)
    .slice()
    .sort((a, b) => Date.parse(b.createdAt || 0) - Date.parse(a.createdAt || 0))
    .slice(0, 5)
    .map(formatAdminReport);
  return {
    total: list.length,
    open,
    inProgress,
    resolved,
    dismissed,
    recent,
  };
}

async function readJsonPayload(ctx, request, response) {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers['content-type'] ?? '')) {
    respond(response, 415, { error: 'Permintaan laporan harus berformat JSON.' });
    return null;
  }
  try {
    const body = await ctx.readJsonBody(request, REPORT_BODY_LIMIT);
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      respond(response, 400, { error: 'Format JSON laporan tidak valid.' });
      return null;
    }
    return body;
  } catch {
    respond(response, 400, { error: 'Body JSON laporan tidak dapat dibaca.' });
    return null;
  }
}

export async function handleUserReportsRoute(ctx, pathname, request, response) {
  const ip = ctx.getClientIp(request);

  if (pathname === '/api/reports/mine') {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return respond(response, 405, { error: 'Gunakan GET.' }, { Allow: 'GET, HEAD' });
    }
    const active = ctx.readSessionUser(request);
    if (!active) return respond(response, 401, { error: 'Masuk terlebih dahulu untuk melihat riwayat laporan Anda.' });
    const list = ensureReportsArray(ctx.store)
      .filter(r => r && r.userId === active.user.id)
      .sort((a, b) => Date.parse(b.createdAt || 0) - Date.parse(a.createdAt || 0))
      .slice(0, 30)
      .map(formatPublicReport);
    return respond(response, 200, { ok: true, total: list.length, reports: list }, {}, request.method);
  }

  if (pathname === '/api/reports') {
    if (request.method !== 'POST') {
      return respond(response, 405, { error: 'Gunakan POST.' }, { Allow: 'POST' });
    }
    if (!ctx.hasLocalOrigin(request)) {
      ctx.audit('csrf_origin_blocked', { ip, detail: 'report-submit' });
      return respond(response, 403, { error: 'Permintaan laporan ditolak karena asal tidak valid.' });
    }
    const active = ctx.readSessionUser(request);
    if (!active) return respond(response, 401, { error: 'Masuk terlebih dahulu untuk mengirim laporan.' });

    const rate = ctx.checkRate(`rpt-usr:${active.user.id}`, 5, 15 * 60 * 1000, ctx.nowFn());
    if (!rate.allowed) {
      return respond(
        response,
        429,
        { error: `Batas pengiriman laporan tercapai. Coba lagi dalam ${rate.retrySec} detik.` },
        { 'Retry-After': String(rate.retrySec) },
      );
    }

    const body = await readJsonPayload(ctx, request, response);
    if (!body) return;

    const category = normalizeCategory(body.category);
    const subject = cleanSingleLine(body.subject, 120);
    const message = cleanMultiline(body.message, 1500);
    const pageContext = cleanSingleLine(body.pageContext, 160);
    const deviceInfo = cleanSingleLine(body.deviceInfo, 120);

    if (subject.length < 4) {
      return respond(response, 400, { error: 'Judul laporan minimal 4 karakter.' });
    }
    if (message.length < 10) {
      return respond(response, 400, { error: 'Jelaskan kendala atau saran minimal 10 karakter.' });
    }

    const nowIso = new Date(ctx.nowFn()).toISOString();
    const record = {
      id: `rpt-${crypto.randomBytes(5).toString('hex')}`,
      userId: active.user.id,
      userName: String(active.user.name || 'Penjelajah').slice(0, 60),
      userEmail: String(active.user.email || '').slice(0, 120),
      category,
      priority: category === 'account' ? 'high' : 'normal',
      subject,
      message,
      pageContext,
      deviceInfo,
      status: 'open',
      adminNote: '',
      handledBy: '',
      createdAt: nowIso,
      updatedAt: nowIso,
      resolvedAt: '',
    };

    const reports = ensureReportsArray(ctx.store);
    reports.unshift(record);
    if (reports.length > MAX_STORED_REPORTS) reports.length = MAX_STORED_REPORTS;
    ctx.store.persist();
    ctx.audit('user_report_created', { ip, email: active.user.email, detail: `id=${record.id},cat=${category}` });
    return respond(response, 201, { ok: true, report: formatPublicReport(record) });
  }

  return respond(response, 404, { error: 'Endpoint laporan tidak ditemukan.' });
}

export async function dispatchAdminReportsRoute(ctx, pathname, parsedUrl, request, response, requireAdmin, ip) {
  if (pathname === '/api/admin/reports' && request.method === 'GET') {
    if (!requireAdmin(request, response)) return true;
    const statusFilter = (parsedUrl.searchParams.get('status') || 'all').toLowerCase();
    const categoryFilter = (parsedUrl.searchParams.get('category') || 'all').toLowerCase();
    const q = (parsedUrl.searchParams.get('q') || '').trim().toLowerCase();
    const all = ensureReportsArray(ctx.store).filter(Boolean).map(formatAdminReport);
    const summary = summarizeReports(all);

    let rows = all.slice().sort((a, b) => Date.parse(b.createdAt || 0) - Date.parse(a.createdAt || 0));
    if (statusFilter !== 'all') rows = rows.filter(r => r.status === statusFilter);
    if (categoryFilter !== 'all') rows = rows.filter(r => r.category === categoryFilter);
    if (q) {
      rows = rows.filter(r => `${r.id} ${r.subject} ${r.message} ${r.userName} ${r.userEmail} ${r.pageContext}`.toLowerCase().includes(q));
    }

    if (parsedUrl.searchParams.get('format') === 'csv') {
      const csv = toReportsCsv(rows);
      response.writeHead(200, {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="sapa-asia-user-reports.csv"',
        'Content-Length': Buffer.byteLength(csv),
        'Cache-Control': 'no-store',
      });
      response.end(csv);
      return true;
    }

    respond(response, 200, {
      ok: true,
      total: rows.length,
      counts: {
        all: summary.total,
        open: summary.open,
        in_progress: summary.inProgress,
        resolved: summary.resolved,
        dismissed: summary.dismissed,
      },
      reports: rows,
    });
    return true;
  }

  const detailMatch = /^\/api\/admin\/reports\/(rpt-[a-f0-9]{6,20})$/.exec(pathname);
  if (detailMatch && request.method === 'GET') {
    if (!requireAdmin(request, response)) return true;
    const found = ensureReportsArray(ctx.store).find(r => r && r.id === detailMatch[1]);
    if (!found) {
      respond(response, 404, { error: 'Laporan tidak ditemukan.' });
      return true;
    }
    respond(response, 200, { ok: true, report: formatAdminReport(found) });
    return true;
  }

  const actionMatch = /^\/api\/admin\/reports\/(rpt-[a-f0-9]{6,20})\/(update|delete)$/.exec(pathname);
  if (!actionMatch) return false;
  if (request.method !== 'POST') {
    respond(response, 405, { error: 'Gunakan POST.' }, { Allow: 'POST' });
    return true;
  }
  const actor = requireAdmin(request, response, { mutate: true });
  if (!actor) return true;

  const reports = ensureReportsArray(ctx.store);
  const idx = reports.findIndex(r => r && r.id === actionMatch[1]);
  if (idx < 0) {
    respond(response, 404, { error: 'Laporan tidak ditemukan.' });
    return true;
  }

  const target = reports[idx];
  const action = actionMatch[2];
  const body = await readJsonPayload(ctx, request, response);
  if (!body) return true;

  if (action === 'update') {
    const nextStatus = Object.hasOwn(body, 'status') ? normalizeStatus(body.status) : target.status;
    const nextPriority = Object.hasOwn(body, 'priority') ? normalizePriority(body.priority) : (target.priority || 'normal');
    const nextNote = Object.hasOwn(body, 'adminNote') ? cleanMultiline(body.adminNote, 600) : (target.adminNote || '');
    const nowIso = new Date(ctx.nowFn()).toISOString();
    target.status = nextStatus;
    target.priority = nextPriority;
    target.adminNote = nextNote;
    target.handledBy = String(actor.user.name || actor.user.email || 'Pengurus').slice(0, 60);
    target.updatedAt = nowIso;
    if (nextStatus === 'resolved' || nextStatus === 'dismissed') {
      target.resolvedAt = target.resolvedAt || nowIso;
    } else {
      target.resolvedAt = '';
    }
    ctx.store.persist();
    ctx.audit('admin_report_updated', {
      ip,
      email: actor.user.email,
      detail: `id=${target.id},status=${nextStatus},prio=${nextPriority}`,
    });
    respond(response, 200, { ok: true, report: formatAdminReport(target) });
    return true;
  }

  if (action === 'delete') {
    const removedId = target.id;
    reports.splice(idx, 1);
    ctx.store.persist();
    ctx.audit('admin_report_deleted', { ip, email: actor.user.email, detail: `id=${removedId}` });
    respond(response, 200, { ok: true, deleted: true, id: removedId });
    return true;
  }

  return false;
}
