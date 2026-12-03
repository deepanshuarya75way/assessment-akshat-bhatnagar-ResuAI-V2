// /* =====================================================
//    RESUAI DASHBOARD – CLIENT-SIDE APPLICATION LOGIC
//    Connects to FastAPI backend · Pure Vanilla JS
// ===================================================== */

// 'use strict';

// /* ===================================================
//    STATE
// =================================================== */
// let allJobs = [];
// let allUsers = [];
// let currentTab = 'dashboard';

// /* ===================================================
//    INIT
// =================================================== */
// document.addEventListener('DOMContentLoaded', () => {
//   updateClock();
//   setInterval(updateClock, 1000);
//   checkSystemStatus();
//   loadDashboard();
//   loadJobs();
//   loadUsers();
//   loadResumes();
//   loadLogs();
//   initDragDrop();
// });

// /* ===================================================
//    CLOCK
// =================================================== */
// function updateClock() {
//   const el = document.getElementById('topbar-time');
//   if (!el) return;
//   const now = new Date();
//   el.textContent = now.toLocaleTimeString('en-IN', {
//     hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true
//   }) + ' · ' + now.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
// }

// /* ===================================================
//    NAVIGATION
// =================================================== */
// function switchTab(tab, el) {
//   if (el && el.tagName === 'A') {
//     el.preventDefault ? el.preventDefault() : (event.returnValue = false);
//   }

//   document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
//   document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));

//   const navEl = document.getElementById(`nav-${tab}`);
//   if (navEl) navEl.classList.add('active');

//   const tabEl = document.getElementById(`tab-${tab}`);
//   if (tabEl) tabEl.classList.add('active');

//   const titles = {
//     dashboard: 'Dashboard', jobs: 'Job Board', ats: 'ATS Matcher',
//     resumes: 'Resume Vault', users: 'Users', logs: 'System Logs'
//   };
//   const bp = document.getElementById('breadcrumb-page');
//   if (bp) bp.textContent = titles[tab] || tab;

//   currentTab = tab;

//   // Close sidebar on mobile
//   if (window.innerWidth <= 768) {
//     document.getElementById('sidebar').classList.remove('open');
//   }

//   return false;
// }

// function toggleSidebar() {
//   document.getElementById('sidebar').classList.toggle('open');
// }

// /* ===================================================
//    SYSTEM STATUS
// =================================================== */
// async function checkSystemStatus() {
//   try {
//     const res = await fetch('/health');
//     const data = await res.json();
//     const chip = document.getElementById('status-chip');
//     const txt  = document.getElementById('status-text');
//     if (data.status === 'ok') {
//       chip.style.background = 'rgba(16,185,129,0.08)';
//       chip.style.border = '1px solid rgba(16,185,129,0.2)';
//       chip.style.color = '#34d399';
//       txt.textContent = 'System Online';
//     }
//   } catch {
//     const chip = document.getElementById('status-chip');
//     const txt  = document.getElementById('status-text');
//     chip.style.background = 'rgba(239,68,68,0.08)';
//     chip.style.border = '1px solid rgba(239,68,68,0.2)';
//     chip.style.color = '#ef4444';
//     txt.textContent = 'Offline';
//     document.querySelectorAll('.stage-status').forEach(s => {
//       s.classList.remove('online');
//       s.classList.add('offline');
//     });
//   }
// }

// /* ===================================================
//    DASHBOARD
// =================================================== */
// async function loadDashboard() {
//   try {
//     const [jobsRes, usersRes, resumesRes] = await Promise.allSettled([
//       fetch('/jobs/latest?limit=6'),
//       fetch('/users'),
//       fetch('/resumes/')
//     ]);

//     // Stats
//     const jobs    = jobsRes.status === 'fulfilled' && jobsRes.value.ok ? await jobsRes.value.json() : [];
//     const users   = usersRes.status === 'fulfilled' && usersRes.value.ok ? await usersRes.value.json() : [];
//     const resumes = resumesRes.status === 'fulfilled' && resumesRes.value.ok ? await resumesRes.value.json() : [];

//     animateCount('stat-jobs-val', jobs.length);
//     animateCount('stat-users-val', users.length);
//     animateCount('stat-resumes-val', resumes.length);

//     const calSynced = jobs.filter(j => j.calendar_synced).length;
//     animateCount('stat-cal-val', calSynced);

//     // Update badge
//     const badge = document.getElementById('jobs-count-badge');
//     if (badge) badge.textContent = jobs.length;

//     // Dashboard job feed
//     renderDashboardFeed(jobs.slice(0, 5));

//   } catch (err) {
//     console.error('Dashboard load error:', err);
//   }
// }

// function animateCount(id, target) {
//   const el = document.getElementById(id);
//   if (!el) return;
//   let current = 0;
//   const step = Math.max(1, Math.floor(target / 25));
//   const interval = setInterval(() => {
//     current = Math.min(current + step, target);
//     el.textContent = current;
//     if (current >= target) clearInterval(interval);
//   }, 40);
// }

// function renderDashboardFeed(jobs) {
//   const feed = document.getElementById('dashboard-job-feed');
//   if (!feed) return;

//   if (!jobs || jobs.length === 0) {
//     feed.innerHTML = '<p style="color:var(--text-muted);font-size:13px;padding:10px 0">No jobs ingested yet. The scheduler will pick them up shortly.</p>';
//     return;
//   }

//   feed.innerHTML = jobs.map(j => `
//     <div class="job-feed-item" onclick="openJobModal(${j.id})" tabindex="0" role="button" aria-label="${j.company} – ${j.role}">
//       <div class="company-avatar" style="${avatarStyle(j.company)}">${initials(j.company)}</div>
//       <div class="job-feed-body">
//         <div class="job-feed-company">${esc(j.company || 'Unknown')}</div>
//         <div class="job-feed-role">${esc(j.role || '—')}</div>
//       </div>
//       <div class="job-feed-meta">
//         <span class="job-type-chip ${chipClass(j.job_type)}">${esc(j.job_type || 'Job')}</span>
//         <span style="font-size:11px;color:var(--text-muted)">${j.location || ''}</span>
//       </div>
//     </div>
//   `).join('');
// }

// /* ===================================================
//    JOBS
// =================================================== */
// async function loadJobs() {
//   try {
//     const res = await fetch('/jobs/');
//     if (!res.ok) throw new Error('Failed');
//     allJobs = await res.json();
//     renderJobs(allJobs);

//     const badge = document.getElementById('jobs-count-badge');
//     if (badge) badge.textContent = allJobs.length;
//   } catch (err) {
//     document.getElementById('jobs-grid').innerHTML =
//       '<p style="color:#ef4444;padding:20px;grid-column:1/-1">Failed to load jobs. Is the server running?</p>';
//   }
// }

// function renderJobs(jobs) {
//   const grid  = document.getElementById('jobs-grid');
//   const empty = document.getElementById('jobs-empty');
//   if (!grid) return;

//   if (!jobs || jobs.length === 0) {
//     grid.innerHTML = '';
//     grid.classList.add('hidden');
//     empty.classList.remove('hidden');
//     return;
//   }

//   grid.classList.remove('hidden');
//   empty.classList.add('hidden');

//   grid.innerHTML = jobs.map(j => `
//     <div class="job-card" onclick="openJobModal(${j.id})" tabindex="0" role="button" aria-label="Open ${j.company} job details">
//       <div class="job-card-header">
//         <div class="company-avatar" style="${avatarStyle(j.company)}">${initials(j.company)}</div>
//         <div>
//           <div class="job-company-name">${esc(j.company || 'Unknown Company')}</div>
//           <div class="job-role-name">${esc(j.role || 'Role not specified')}</div>
//         </div>
//       </div>
//       <div class="job-card-chips">
//         ${j.job_type ? `<span class="job-type-chip ${chipClass(j.job_type)}">${esc(j.job_type)}</span>` : ''}
//         ${j.location ? `<span class="job-type-chip chip-default">📍 ${esc(j.location)}</span>` : ''}
//         ${j.batch    ? `<span class="job-type-chip chip-default">Batch ${esc(j.batch)}</span>` : ''}
//       </div>
//       <div class="job-card-meta">
//         <div class="meta-item">
//           <span class="meta-key">CTC / Stipend</span>
//           <span class="meta-val">${esc(j.ctc || j.stipend || '—')}</span>
//         </div>
//         <div class="meta-item">
//           <span class="meta-key">Min. CGPA</span>
//           <span class="meta-val">${esc(j.minimum_cgpa || '—')}</span>
//         </div>
//       </div>
//       <div class="job-card-deadline">
//         <span>Deadline</span>
//         <span class="deadline-val">${esc(j.application_deadline || 'Not specified')}</span>
//       </div>
//     </div>
//   `).join('');
// }

// function filterJobs() {
//   const search    = (document.getElementById('job-search')?.value || '').toLowerCase();
//   const batch     = (document.getElementById('job-batch')?.value || '').toLowerCase();
//   const typeFilter = (document.getElementById('job-type-filter')?.value || '').toLowerCase();

//   const filtered = allJobs.filter(j => {
//     const matchSearch = !search ||
//       (j.company || '').toLowerCase().includes(search) ||
//       (j.role    || '').toLowerCase().includes(search);
//     const matchBatch  = !batch  || (j.batch || '').toLowerCase().includes(batch);
//     const matchType   = !typeFilter || (j.job_type || '').toLowerCase().includes(typeFilter);
//     return matchSearch && matchBatch && matchType;
//   });

//   renderJobs(filtered);
// }

// function clearJobFilters() {
//   ['job-search', 'job-batch'].forEach(id => {
//     const el = document.getElementById(id);
//     if (el) el.value = '';
//   });
//   const sel = document.getElementById('job-type-filter');
//   if (sel) sel.value = '';
//   renderJobs(allJobs);
// }

// function handleGlobalSearch(val) {
//   if (currentTab !== 'jobs') {
//     switchTab('jobs', null);
//   }
//   const el = document.getElementById('job-search');
//   if (el) { el.value = val; filterJobs(); }
// }

// /* ===================================================
//    JOB MODAL
// =================================================== */
// async function openJobModal(jobId) {
//   const job = allJobs.find(j => j.id === jobId);
//   if (!job) {
//     try {
//       const res = await fetch(`/jobs/${jobId}`);
//       if (!res.ok) { showToast('Job not found', 'error'); return; }
//       const j = await res.json();
//       renderJobModal(j);
//     } catch { showToast('Failed to load job', 'error'); return; }
//   } else {
//     renderJobModal(job);
//   }
//   document.getElementById('job-modal').classList.remove('hidden');
// }

// function renderJobModal(j) {
//   document.getElementById('job-modal-title').textContent = j.role || 'Job Details';
//   document.getElementById('job-modal-company').textContent = j.company || '';

//   const skills = (j.skills_required || []).map(s => `
//     <span style="display:inline-block;background:rgba(37,99,235,0.1);border:1px solid rgba(37,99,235,0.2);
//     color:var(--blue-300);font-size:12px;padding:3px 10px;border-radius:20px;margin:3px;">${esc(s)}</span>
//   `).join('');

//   const branches = (j.eligible_branches || []).join(', ') || '—';
//   const process  = (j.selection_process || []).map((p,i) => `
//     <div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--border)">
//       <span style="width:22px;height:22px;border-radius:50%;background:rgba(37,99,235,0.15);color:var(--blue-300);
//       font-size:11px;font-weight:700;display:grid;place-items:center;flex-shrink:0">${i+1}</span>
//       <span style="font-size:13px;color:var(--text-secondary)">${esc(p)}</span>
//     </div>
//   `).join('');

//   document.getElementById('job-modal-body').innerHTML = `
//     <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:18px">
//       ${metaBlock('Job Type',    j.job_type)}
//       ${metaBlock('Location',    j.location)}
//       ${metaBlock('CTC',         j.ctc)}
//       ${metaBlock('Stipend',     j.stipend)}
//       ${metaBlock('Min. CGPA',   j.minimum_cgpa)}
//       ${metaBlock('Batch',       j.batch)}
//       ${metaBlock('Eligible Branches', branches)}
//       ${metaBlock('Deadline',    j.application_deadline)}
//       ${metaBlock('Calendar',    j.calendar_synced ? '✅ Synced' : '⏳ Pending')}
//     </div>
//     ${j.job_description ? `
//       <div style="margin-bottom:18px">
//         <div class="ats-detail-label">Job Description</div>
//         <div style="background:rgba(255,255,255,0.02);border:1px solid var(--border);border-radius:8px;
//         padding:14px;font-size:13px;color:var(--text-secondary);line-height:1.7;max-height:200px;overflow-y:auto">
//           ${esc(j.job_description)}
//         </div>
//       </div>` : ''}
//     ${skills ? `<div style="margin-bottom:18px"><div class="ats-detail-label">Skills Required</div><div style="margin-top:8px">${skills}</div></div>` : ''}
//     ${process ? `<div><div class="ats-detail-label">Selection Process</div><div style="margin-top:8px">${process}</div></div>` : ''}
//     ${j.apply_url ? `
//       <div style="margin-top:18px;padding-top:14px;border-top:1px solid var(--border)">
//         <a href="${esc(j.apply_url)}" target="_blank" class="btn-primary" style="text-decoration:none;display:inline-flex">
//           Apply Now ↗
//         </a>
//       </div>` : ''}
//   `;
// }

// function metaBlock(label, val) {
//   if (!val) return '';
//   return `
//     <div class="ats-detail-item">
//       <div class="ats-detail-label">${esc(label)}</div>
//       <div class="ats-detail-val">${esc(String(val))}</div>
//     </div>`;
// }

// function closeJobModal() {
//   document.getElementById('job-modal').classList.add('hidden');
// }

// /* ===================================================
//    ATS MATCHER
// =================================================== */
// async function runAtsMatch() {
//   const userId = document.getElementById('ats-user-id')?.value?.trim();
//   const jobId  = document.getElementById('ats-job-id')?.value?.trim();

//   if (!userId || !jobId) { showToast('Please enter both User ID and Job ID', 'error'); return; }

//   const btn = document.getElementById('ats-match-btn');
//   btn.disabled = true;
//   btn.textContent = 'Analysing… (AI may take ~30s)';

//   const controller = new AbortController();
//   const timeoutId  = setTimeout(() => controller.abort(), 90_000);

//   try {
//     const res = await fetch(`/ats/match/${userId}/${jobId}`, { method: 'POST', signal: controller.signal });
//     if (!res.ok) {
//       const err = await res.json();
//       throw new Error(err.detail || 'Match failed');
//     }
//     const data = await res.json();
//     clearTimeout(timeoutId);
//     renderAtsResult(data);
//     showToast('ATS match computed!', 'success');
//   } catch (err) {
//     clearTimeout(timeoutId);
//     const msg = err.name === 'AbortError' ? 'Request timed out. Try again.' : err.message;
//     showToast(msg, 'error');
//   } finally {
//     btn.disabled = false;
//     btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16"><circle cx="12" cy="12" r="9"/><path d="M9 12l2 2 4-4"/></svg> Analyze Match`;
//   }
// }

// async function loadUserMatches() {
//   const userId = document.getElementById('ats-view-user')?.value?.trim();
//   if (!userId) { showToast('Enter a User ID', 'error'); return; }

//   try {
//     const res = await fetch(`/ats/resume/${userId}`);
//     if (!res.ok) {
//       const err = await res.json();
//       throw new Error(err.detail || 'Failed');
//     }
//     const matches = await res.json();
//     renderMatchList(matches);
//   } catch (err) {
//     showToast(err.message, 'error');
//   }
// }

// function renderAtsResult(data) {
//   const placeholder = document.getElementById('ats-result-placeholder');
//   const content     = document.getElementById('ats-result-content');

//   placeholder.classList.add('hidden');
//   content.classList.remove('hidden');

//   const score   = parseFloat(data.match_score || data.score || 0);
//   const pct     = Math.round(score * (score <= 1 ? 100 : 1));
//   const cls     = pct >= 70 ? 'score-good' : pct >= 45 ? 'score-mid' : 'score-low';
//   const label   = pct >= 70 ? '🎯 Strong Match' : pct >= 45 ? '⚡ Moderate Match' : '⚠️ Weak Match';

//   content.innerHTML = `
//     <div class="ats-result-card">
//       <div class="ats-score-banner ${cls}">
//         <div class="score-number">${pct}%</div>
//         <div class="score-label">${label}</div>
//       </div>
//       <div class="ats-detail-grid">
//         ${metaBlock('User ID',  data.user_id)}
//         ${metaBlock('Job ID',   data.job_id)}
//         ${metaBlock('Match ID', data.id)}
//         ${metaBlock('Computed', data.created_at ? new Date(data.created_at).toLocaleString('en-IN') : '—')}
//       </div>
//       ${data.matched_skills?.length ? `
//         <div class="ats-detail-label" style="margin-bottom:8px">Matched Skills</div>
//         <div>${data.matched_skills.map(s =>
//           `<span style="display:inline-block;background:rgba(16,185,129,0.1);border:1px solid rgba(16,185,129,0.2);
//           color:#34d399;font-size:12px;padding:3px 10px;border-radius:20px;margin:3px;">${esc(s)}</span>`
//         ).join('')}</div>` : ''}
//       ${data.missing_skills?.length ? `
//         <div class="ats-detail-label" style="margin-top:14px;margin-bottom:8px">Missing Skills</div>
//         <div>${data.missing_skills.map(s =>
//           `<span style="display:inline-block;background:rgba(239,68,68,0.08);border:1px solid rgba(239,68,68,0.2);
//           color:#ef4444;font-size:12px;padding:3px 10px;border-radius:20px;margin:3px;">${esc(s)}</span>`
//         ).join('')}</div>` : ''}
//       ${data.suggestions ? `
//         <div class="ats-detail-label" style="margin-top:14px;margin-bottom:6px">AI Suggestions</div>
//         <div style="background:rgba(255,255,255,0.02);border:1px solid var(--border);border-radius:8px;
//         padding:14px;font-size:13px;color:var(--text-secondary);line-height:1.7">${esc(data.suggestions)}</div>` : ''}
//     </div>
//   `;
// }

// function renderMatchList(matches) {
//   const placeholder = document.getElementById('ats-result-placeholder');
//   const content     = document.getElementById('ats-result-content');
//   placeholder.classList.add('hidden');
//   content.classList.remove('hidden');

//   if (!matches || matches.length === 0) {
//     content.innerHTML = `<div class="ats-placeholder"><p class="empty-title">No matches found for this user.</p></div>`;
//     return;
//   }

//   content.innerHTML = `
//     <div class="ats-result-card">
//       <div class="card-header">
//         <h3 class="card-title">All Matches — ${matches.length} result${matches.length !== 1 ? 's' : ''}</h3>
//       </div>
//       <div style="display:flex;flex-direction:column;gap:10px">
//         ${matches.map(m => {
//           const score = parseFloat(m.match_score || m.score || 0);
//           const pct   = Math.round(score * (score <= 1 ? 100 : 1));
//           const cls   = pct >= 70 ? 'score-good' : pct >= 45 ? 'score-mid' : 'score-low';
//           return `
//             <div style="display:flex;align-items:center;gap:14px;padding:14px;border-radius:10px;
//             border:1px solid var(--border);background:rgba(255,255,255,0.02)">
//               <div class="ats-score-banner ${cls}" style="padding:10px 18px;margin:0;min-width:70px;text-align:center">
//                 <div style="font-size:22px;font-weight:800;font-family:'Space Grotesk',sans-serif">${pct}%</div>
//               </div>
//               <div>
//                 <div style="font-size:14px;font-weight:600;color:var(--text-primary)">Job #${m.job_id}</div>
//                 <div style="font-size:12px;color:var(--text-muted);margin-top:3px">Match ID: ${m.id}</div>
//               </div>
//             </div>`;
//         }).join('')}
//       </div>
//     </div>`;
// }

// /* ===================================================
//    RESUMES
// =================================================== */
// /* =====================================================
//    RESUME LIBRARY: VAULTS + TAGS
// ===================================================== */

// let allResumes = [];
// let allVaults = [];
// let selectedVault = 'All';
// let currentResumeUserId = null;

// function getResumeUserId() {
//   return (
//     currentResumeUserId ||
//     document.getElementById('upload-user-id')?.value?.trim() ||
//     ''
//   );
// }

// function parseLabels(value) {
//   return [...new Set(
//     (value || '')
//       .split(',')
//       .map(x => x.trim())
//       .filter(Boolean)
//   )];
// }


// async function loadResumes() {
//   const el = document.getElementById('resumes-list');

//   try {
//     // Fetch users first because GET /resumes/ requires user_id.
//     let users = allUsers;

//     if (!Array.isArray(users) || users.length === 0) {
//       const usersRes = await fetch('/users');

//       if (!usersRes.ok) {
//         throw new Error(`Users API failed: ${usersRes.status}`);
//       }

//       const usersData = await usersRes.json();
//       users = Array.isArray(usersData) ? usersData : usersData.users || [];
//     }

//     if (users.length === 0) {
//       renderResumeList([]);
//       animateCount('stat-resumes-val', 0);
//       return;
//     }

//     // Fetch resumes separately for every user.
//     const results = await Promise.all(
//       users.map(async user => {
//         const res = await fetch(`/resumes/?user_id=${encodeURIComponent(user.id)}`);

//         if (!res.ok) {
//           const detail = await res.text();
//           throw new Error(`Resume API failed for user ${user.id}: ${res.status} ${detail}`);
//         }

//         const data = await res.json();
//         return Array.isArray(data) ? data : data.resumes || [];
//       })
//     );

//     const resumes = results.flat();

//     renderResumeList(resumes);
//     animateCount('stat-resumes-val', resumes.length);

//   } catch (err) {
//     console.error('loadResumes error:', err);

//     if (el) {
//       el.innerHTML = `
//         <p style="color:#ef4444;padding:12px">
//           Could not load resumes: ${esc(err.message)}
//         </p>`;
//     }
//   }
// }


// function renderVaults() {
//   const el = document.getElementById('vault-list');
//   if (!el) return;

//   const total = allResumes.length;

//   const items = [
//     { name: 'All', resume_count: total },
//     ...allVaults
//   ];

//   el.innerHTML = items.map(v => `
//     <button
//       class="vault-item ${selectedVault === v.name ? 'active' : ''}"
//       onclick="selectVault('${esc(v.name).replace(/'/g, '&#39;')}')"
//     >
//       <span class="vault-item-icon">▣</span>
//       <span class="vault-item-name">${esc(v.name)}</span>
//       <span class="vault-count">${v.resume_count}</span>
//     </button>
//   `).join('');
// }

// function selectVault(name) {
//   selectedVault = name;
//   renderVaults();
//   filterResumes();
// }

// function filterResumes() {
//   const query = (
//     document.getElementById('resume-search')?.value || ''
//   ).toLowerCase();

//   const filtered = allResumes.filter(r => {
//     const matchesVault =
//       selectedVault === 'All' || (r.vault || 'My Resumes') === selectedVault;

//     const labels = (r.labels || []).join(' ').toLowerCase();

//     const matchesSearch =
//       !query ||
//       (r.file_name || '').toLowerCase().includes(query) ||
//       labels.includes(query);

//     return matchesVault && matchesSearch;
//   });

//   renderResumeList(filtered);
// }

// function renderResumeList(resumes) {
//   const el = document.getElementById('resumes-list');
//   if (!el) return;

//   if (!resumes.length) {
//     el.innerHTML = `
//       <div class="resume-empty">
//         No resumes found in this vault.
//       </div>`;
//     return;
//   }

//   el.innerHTML = resumes.map(r => {
//     const labels = (r.labels || []).map(tag => `
//       <span class="resume-tag">${esc(tag)}</span>
//     `).join('');

//     const vaultOptions = allVaults.map(v => `
//       <option
//         value="${esc(v.name)}"
//         ${(r.vault || 'My Resumes') === v.name ? 'selected' : ''}
//       >${esc(v.name)}</option>
//     `).join('');

//     return `
//       <div class="resume-item resume-library-item">
//         <div class="resume-icon">📄</div>

//         <div class="resume-info">
//           <div class="resume-filename">
//             ${esc(r.file_name || 'resume.pdf')}
//           </div>

//           <div class="resume-meta">
//             User #${esc(r.user_id)} ·
//             ${r.created_at
//               ? new Date(r.created_at).toLocaleDateString('en-IN')
//               : ''}
//             · ${esc(r.vault || 'My Resumes')}
//           </div>

//           <div class="resume-tags">
//             ${labels || '<span class="resume-no-tags">No tags</span>'}
//           </div>

//           <div class="resume-item-controls">
//             <select
//               class="filter-select resume-vault-select"
//               id="move-vault-${r.id}"
//               aria-label="Move resume to vault"
//             >
//               ${vaultOptions}
//             </select>

//             <button
//               class="btn-ghost small"
//               onclick="moveResume(${r.id})"
//             >Move</button>

//             <button
//               class="btn-ghost small"
//               onclick="editResumeTags(${r.id})"
//             >Edit tags</button>
//           </div>
//         </div>

//         <button
//           class="action-btn"
//           title="Delete resume"
//           onclick="deleteResume(${r.id})"
//         >✕</button>
//       </div>
//     `;
//   }).join('');
// }

// async function createVault() {
//   const name = prompt('Enter a name for the new vault:');
//   if (name === null) return;

//   const vault = name.trim();

//   if (!vault) {
//     showToast('Vault name cannot be empty.', 'error');
//     return;
//   }

//   if (vault.length > 100) {
//     showToast('Vault name must be 100 characters or fewer.', 'error');
//     return;
//   }

//   if (allVaults.some(v => v.name.toLowerCase() === vault.toLowerCase())) {
//     showToast('This vault already exists.', 'error');
//     return;
//   }

//   // Vaults are derived from resumes, so create the vault by moving
//   // an existing resume into it.
//   if (!allResumes.length) {
//     showToast('Upload a resume first to create a vault.', 'info');
//     return;
//   }

//   const resumeId = prompt(
//     `Enter the ID of the resume to place in "${vault}":\n` +
//     allResumes.map(r => `${r.id}: ${r.file_name}`).join('\n')
//   );

//   if (resumeId === null) return;

//   const resume = allResumes.find(r => r.id === Number(resumeId));

//   if (!resume) {
//     showToast('Invalid resume ID.', 'error');
//     return;
//   }

//   await moveResume(resume.id, vault);
// }

// async function renameSelectedVault() {
//   if (selectedVault === 'All') {
//     showToast('Select a vault first.', 'error');
//     return;
//   }

//   const newName = prompt('Enter the new vault name:', selectedVault);
//   if (newName === null) return;

//   const name = newName.trim();

//   if (!name || name.length > 100) {
//     showToast('Enter a valid vault name (1–100 characters).', 'error');
//     return;
//   }

//   try {
//     const userId = getResumeUserId();

//     const res = await fetch(
//       `/resumes/vaults/${encodeURIComponent(selectedVault)}?user_id=${encodeURIComponent(userId)}`,
//       {
//         method: 'PATCH',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ new_name: name })
//       }
//     );

//     const data = await res.json();
//     if (!res.ok) throw new Error(data.detail || 'Rename failed.');

//     selectedVault = name;
//     showToast('Vault renamed.', 'success');
//     await loadResumes();
//   } catch (err) {
//     showToast(err.message, 'error');
//   }
// }

// async function moveResume(resumeId, targetVault = null) {
//   const select = document.getElementById(`move-vault-${resumeId}`);
//   const vault = (targetVault || select?.value || '').trim();

//   if (!vault) {
//     showToast('Select a destination vault.', 'error');
//     return;
//   }

//   try {
//     const userId = getResumeUserId();

//     const res = await fetch(
//       `/resumes/${resumeId}/vault?user_id=${encodeURIComponent(userId)}`,
//       {
//         method: 'PATCH',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ vault })
//       }
//     );

//     const data = await res.json();
//     if (!res.ok) throw new Error(data.detail || 'Move failed.');

//     showToast('Resume moved successfully.', 'success');
//     await loadResumes();
//   } catch (err) {
//     showToast(err.message, 'error');
//   }
// }

// async function editResumeTags(resumeId) {
//   const resume = allResumes.find(r => r.id === resumeId);
//   if (!resume) return;

//   const current = (resume.labels || []).join(', ');
//   const input = prompt('Enter comma-separated tags:', current);

//   if (input === null) return;

//   const labels = parseLabels(input);

//   try {
//     const userId = getResumeUserId();

//     const res = await fetch(
//       `/resumes/${resumeId}/labels/${encodeURIComponent(userId)}`,
//       {
//         method: 'PATCH',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ labels })
//       }
//     );

//     const data = await res.json();
//     if (!res.ok) throw new Error(data.detail || 'Could not update tags.');

//     showToast('Tags updated.', 'success');
//     await loadResumes();
//   } catch (err) {
//     showToast(err.message, 'error');
//   }
// }

// async function uploadResume() {
//   const file = document.getElementById('resume-file')?.files?.[0];
//   const userId = document.getElementById('upload-user-id')?.value?.trim();
//   const vault = (
//     document.getElementById('upload-vault')?.value || 'My Resumes'
//   ).trim();
//   const labels = parseLabels(
//     document.getElementById('upload-labels')?.value
//   );
//   const status = document.getElementById('upload-status');

//   if (!file) {
//     showToast('Select a PDF file first.', 'error');
//     return;
//   }

//   if (!userId) {
//     showToast('Enter a User ID.', 'error');
//     return;
//   }

//   if (!vault || vault.length > 100) {
//     showToast('Enter a valid vault name (1–100 characters).', 'error');
//     return;
//   }

//   const btn = document.getElementById('upload-btn');
//   btn.disabled = true;
//   status.className = 'upload-status hidden';

//   const stages = [
//     '📤 Uploading file…',
//     '🤖 AI is parsing your resume…',
//     '⏳ Groq LLM processing…',
//     '🔄 Computing ATS scores…'
//   ];

//   let stageIdx = 0;
//   btn.textContent = stages[0];

//   const stageTimer = setInterval(() => {
//     stageIdx = Math.min(stageIdx + 1, stages.length - 1);
//     btn.textContent = stages[stageIdx];
//   }, 7000);

//   const controller = new AbortController();
//   const timeoutId = setTimeout(() => controller.abort(), 90000);

//   try {
//     const form = new FormData();
//     form.append('file', file);
//     form.append('vault', vault);
//     labels.forEach(label => form.append('labels', label));

//     const res = await fetch(`/resumes/upload/${encodeURIComponent(userId)}`, {
//       method: 'POST',
//       body: form,
//       signal: controller.signal
//     });

//     clearTimeout(timeoutId);

//     const data = await res.json();
//     if (!res.ok) throw new Error(data.detail || 'Upload failed.');

//     currentResumeUserId = userId;
//     selectedVault = vault;

//     status.className = 'upload-status success';
//     status.textContent = 'Resume uploaded, parsed and ATS updated successfully!';
//     showToast('Resume uploaded successfully.', 'success');

//     document.getElementById('resume-file').value = '';
//     document.getElementById('upload-filename').textContent = 'No file selected';
//     document.getElementById('upload-labels').value = '';

//     await loadResumes();
//   } catch (err) {
//     clearTimeout(timeoutId);

//     const msg = err.name === 'AbortError'
//       ? 'Request timed out. The server may still be processing.'
//       : err.message;

//     status.className = 'upload-status error';
//     status.textContent = msg;
//     showToast(msg, 'error');
//   } finally {
//     clearInterval(stageTimer);
//     btn.disabled = false;
//     btn.innerHTML = 'Upload &amp; Parse';
//   }
// }

// async function deleteResume(resumeId) {
//   if (!confirm('Delete this resume?')) return;

//   try {
//     const userId = getResumeUserId();

//     const res = await fetch(
//       `/resumes/${resumeId}?user_id=${encodeURIComponent(userId)}`,
//       { method: 'DELETE' }
//     );

//     const data = await res.json();
//     if (!res.ok) throw new Error(data.detail || 'Delete failed.');

//     showToast('Resume deleted.', 'success');
//     await loadResumes();
//   } catch (err) {
//     showToast(err.message, 'error');
//   }
// }
// /* ===================================================
//    USERS
// =================================================== */
// async function loadUsers() {
//   try {
//     const res = await fetch('/users');
//     if (!res.ok) throw new Error('Failed');
//     allUsers = await res.json();
//     renderUsersTable(allUsers);
//     animateCount('stat-users-val', allUsers.length);
//   } catch {
//     const tb = document.getElementById('users-tbody');
//     if (tb) tb.innerHTML = '<tr><td colspan="7" class="table-loading" style="color:#ef4444">Failed to load users</td></tr>';
//   }
// }

// function renderUsersTable(users) {
//   const tbody = document.getElementById('users-tbody');
//   if (!tbody) return;

//   if (!users || users.length === 0) {
//     tbody.innerHTML = '<tr><td colspan="7" class="table-loading">No users found. Add a user to get started.</td></tr>';
//     return;
//   }

//   tbody.innerHTML = users.map(u => `
//     <tr>
//       <td>${u.id}</td>
//       <td class="td-primary">${esc(u.name || '—')}</td>
//       <td>${esc(u.email || '—')}</td>
//       <td>${esc(u.branch || '—')}</td>
//       <td>${esc(u.batch || '—')}</td>
//       <td>${esc(u.cgpa != null ? String(u.cgpa) : '—')}</td>
//       <td>
//         <button class="action-btn" title="View ATS matches" onclick="viewUserAts(${u.id})">
//           <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="15" height="15">
//             <circle cx="12" cy="12" r="9"/><path d="M9 12l2 2 4-4"/>
//           </svg>
//         </button>
//       </td>
//     </tr>
//   `).join('');
// }

// function viewUserAts(userId) {
//   switchTab('ats', document.getElementById('nav-ats'));
//   const el = document.getElementById('ats-view-user');
//   if (el) { el.value = userId; loadUserMatches(); }
// }

// function openUserModal() {
//   document.getElementById('user-modal').classList.remove('hidden');
// }

// function closeUserModal() {
//   document.getElementById('user-modal').classList.add('hidden');
// }

// async function createUser() {
//   const name   = document.getElementById('u-name')?.value?.trim();
//   const email  = document.getElementById('u-email')?.value?.trim();
//   const branch = document.getElementById('u-branch')?.value?.trim();
//   const batch  = document.getElementById('u-batch')?.value?.trim();
//   const cgpa   = document.getElementById('u-cgpa')?.value?.trim();

//   if (!name || !email) { showToast('Name and email are required', 'error'); return; }

//   try {
//     const res = await fetch('/users', {
//       method: 'POST',
//       headers: { 'Content-Type': 'application/json' },
//       body: JSON.stringify({ name, email, branch, batch, cgpa: cgpa ? parseFloat(cgpa) : null })
//     });

//     if (!res.ok) {
//       const err = await res.json();
//       throw new Error(err.detail || 'Failed to create user');
//     }

//     showToast('User created!', 'success');
//     closeUserModal();
//     loadUsers();

//     // Clear form
//     ['u-name','u-email','u-branch','u-batch','u-cgpa'].forEach(id => {
//       const el = document.getElementById(id);
//       if (el) el.value = '';
//     });
//   } catch (err) {
//     showToast(err.message, 'error');
//   }
// }

// /* ===================================================
//    LOGS
// =================================================== */
// async function loadLogs() {
//   try {
//     const res = await fetch('/logs-data');
//     if (!res.ok) {
//       // Fallback: use the HTML endpoint and parse
//       loadLogsFromHtml();
//       return;
//     }
//     const data = await res.json();
//     setLog('log-out', 'out-lines', data.out || 'No output log yet.');
//     setLog('log-err', 'err-lines', data.err || 'No error log yet.');
//   } catch {
//     loadLogsFromHtml();
//   }
// }

// async function loadLogsFromHtml() {
//   try {
//     const res = await fetch('/status');
//     if (!res.ok) throw new Error();
//     const text = await res.text();
//     const parser = new DOMParser();
//     const doc = parser.parseFromString(text, 'text/html');
//     const pre = doc.querySelector('pre');
//     const content = pre ? pre.textContent : 'No log available.';
//     setLog('log-out', 'out-lines', content);
//     setLog('log-err', 'err-lines', 'See application output.');
//   } catch {
//     setLog('log-out', 'out-lines', 'Could not load logs. Check server.');
//     setLog('log-err', 'err-lines', 'Could not load error log.');
//   }
// }

// function setLog(logId, countId, content) {
//   const el = document.getElementById(logId);
//   const ct = document.getElementById(countId);
//   if (!el) return;
//   el.textContent = content;
//   if (ct) ct.textContent = content.split('\n').length + ' lines';
//   // Auto-scroll to bottom
//   el.scrollTop = el.scrollHeight;
// }

// function clearLogs() {
//   setLog('log-out', 'out-lines', '');
//   setLog('log-err', 'err-lines', '');
// }

// /* ===================================================
//    REFRESH ALL
// =================================================== */
// function refreshAll() {
//   loadDashboard();
//   loadJobs();
//   loadUsers();
//   loadResumes();
//   loadLogs();
//   checkSystemStatus();
//   showToast('Refreshing all data…', 'info');
// }

// /* ===================================================
//    TOAST NOTIFICATIONS
// =================================================== */
// function showToast(msg, type = 'info') {
//   const container = document.getElementById('toast-container');
//   const toast = document.createElement('div');
//   toast.className = `toast ${type}`;

//   const icons = {
//     success: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18"><circle cx="12" cy="12" r="10"/><path d="M9 12l2 2 4-4"/></svg>',
//     error:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
//     info:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>',
//   };

//   toast.innerHTML = `${icons[type] || icons.info}<span>${esc(msg)}</span>`;
//   container.appendChild(toast);
//   setTimeout(() => {
//     toast.style.animation = 'toastIn 0.3s ease reverse';
//     setTimeout(() => toast.remove(), 300);
//   }, 3500);
// }

// /* ===================================================
//    UTILITIES
// =================================================== */
// function esc(str) {
//   if (str == null) return '';
//   return String(str)
//     .replace(/&/g, '&amp;')
//     .replace(/</g, '&lt;')
//     .replace(/>/g, '&gt;')
//     .replace(/"/g, '&quot;')
//     .replace(/'/g, '&#039;');
// }

// function initials(str) {
//   if (!str) return '?';
//   const words = str.trim().split(/\s+/).filter(Boolean);
//   if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
//   return (words[0][0] + words[1][0]).toUpperCase();
// }

// const AVATAR_PALETTES = [
//   ['#1d4ed8','#3b82f6'], ['#0e7490','#06b6d4'], ['#7c3aed','#8b5cf6'],
//   ['#065f46','#10b981'], ['#92400e','#f59e0b'], ['#be123c','#f43f5e'],
//   ['#1e3a5f','#2563eb'], ['#134e4a','#14b8a6'],
// ];

// function avatarStyle(company) {
//   const idx = company ? (company.charCodeAt(0) + (company.charCodeAt(1) || 0)) % AVATAR_PALETTES.length : 0;
//   const [from, to] = AVATAR_PALETTES[idx];
//   return `background:linear-gradient(135deg,${from},${to});color:#fff;`;
// }

// function chipClass(type) {
//   if (!type) return 'chip-default';
//   const t = type.toLowerCase();
//   if (t.includes('intern'))    return 'chip-internship';
//   if (t.includes('full') || t.includes('fte')) return 'chip-fulltime';
//   if (t.includes('ppo'))       return 'chip-ppo';
//   return 'chip-default';
// }

// /* Close modals on overlay click */
// document.addEventListener('click', e => {
//   if (e.target.id === 'job-modal')  closeJobModal();
//   if (e.target.id === 'user-modal') closeUserModal();
// });

// /* Close modals on Escape */
// document.addEventListener('keydown', e => {
//   if (e.key === 'Escape') {
//     closeJobModal();
//     closeUserModal();
//   }
// });








/* =====================================================
   RESUAI DASHBOARD – CLIENT-SIDE APPLICATION LOGIC
   Connects to FastAPI backend · Pure Vanilla JS
===================================================== */

'use strict';

/* ===================================================
   STATE
=================================================== */
let allJobs = [];
let allUsers = [];
let currentTab = 'dashboard';

/* ===================================================
   INIT
=================================================== */
document.addEventListener('DOMContentLoaded', async () => {
  updateClock();
  setInterval(updateClock, 1000);
  checkSystemStatus();
  loadJobs();
  loadLogs();
  initDragDrop();

  // Resume API requires user_id, so load users before resumes.
  await loadUsers();
  await loadResumes();
  await loadDashboard();
});

/* ===================================================
   CLOCK
=================================================== */
function updateClock() {
  const el = document.getElementById('topbar-time');
  if (!el) return;
  const now = new Date();
  el.textContent = now.toLocaleTimeString('en-IN', {
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true
  }) + ' · ' + now.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

/* ===================================================
   NAVIGATION
=================================================== */
function switchTab(tab, el) {
  if (el && el.tagName === 'A') {
    el.preventDefault ? el.preventDefault() : (event.returnValue = false);
  }

  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));

  const navEl = document.getElementById(`nav-${tab}`);
  if (navEl) navEl.classList.add('active');

  const tabEl = document.getElementById(`tab-${tab}`);
  if (tabEl) tabEl.classList.add('active');

  const titles = {
    dashboard: 'Dashboard', jobs: 'Job Board', ats: 'ATS Matcher',
    resumes: 'Resume Vault', users: 'Users', logs: 'System Logs'
  };
  const bp = document.getElementById('breadcrumb-page');
  if (bp) bp.textContent = titles[tab] || tab;

  currentTab = tab;

  if (window.innerWidth <= 768) {
    document.getElementById('sidebar').classList.remove('open');
  }

  return false;
}

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
}

/* ===================================================
   SYSTEM STATUS
=================================================== */
async function checkSystemStatus() {
  try {
    const res = await fetch('/health');
    const data = await res.json();
    const chip = document.getElementById('status-chip');
    const txt  = document.getElementById('status-text');
    if (data.status === 'ok') {
      chip.style.background = 'rgba(16,185,129,0.08)';
      chip.style.border = '1px solid rgba(16,185,129,0.2)';
      chip.style.color = '#34d399';
      txt.textContent = 'System Online';
    }
  } catch {
    const chip = document.getElementById('status-chip');
    const txt  = document.getElementById('status-text');
    chip.style.background = 'rgba(239,68,68,0.08)';
    chip.style.border = '1px solid rgba(239,68,68,0.2)';
    chip.style.color = '#ef4444';
    txt.textContent = 'Offline';
    document.querySelectorAll('.stage-status').forEach(s => {
      s.classList.remove('online');
      s.classList.add('offline');
    });
  }
}

/* ===================================================
   DASHBOARD
=================================================== */
async function loadDashboard() {
  try {
    const jobsRes = await fetch('/jobs/latest?limit=6');
    if (!jobsRes.ok) throw new Error(`Jobs API returned ${jobsRes.status}`);

    const payload = await jobsRes.json();
    const jobs = Array.isArray(payload) ? payload : (payload.jobs || []);

    animateCount('stat-jobs-val', jobs.length);
    animateCount('stat-users-val', allUsers.length);
    animateCount('stat-resumes-val', allResumes.length);
    animateCount('stat-cal-val', jobs.filter(j => j.calendar_synced).length);

    const badge = document.getElementById('jobs-count-badge');
    if (badge) badge.textContent = jobs.length;
    renderDashboardFeed(jobs.slice(0, 5));
  } catch (err) {
    console.error('Dashboard load error:', err);
  }
}

function animateCount(id, target) {
  const el = document.getElementById(id);
  if (!el) return;
  let current = 0;
  const step = Math.max(1, Math.floor(target / 25));
  const interval = setInterval(() => {
    current = Math.min(current + step, target);
    el.textContent = current;
    if (current >= target) clearInterval(interval);
  }, 40);
}

function renderDashboardFeed(jobs) {
  const feed = document.getElementById('dashboard-job-feed');
  if (!feed) return;

  if (!jobs || jobs.length === 0) {
    feed.innerHTML = '<p style="color:var(--text-muted);font-size:13px;padding:10px 0">No jobs ingested yet. The scheduler will pick them up shortly.</p>';
    return;
  }

  feed.innerHTML = jobs.map(j => `
    <div class="job-feed-item" onclick="openJobModal(${j.id})" tabindex="0" role="button" aria-label="${j.company} – ${j.role}">
      <div class="company-avatar" style="${avatarStyle(j.company)}">${initials(j.company)}</div>
      <div class="job-feed-body">
        <div class="job-feed-company">${esc(j.company || 'Unknown')}</div>
        <div class="job-feed-role">${esc(j.role || '—')}</div>
      </div>
      <div class="job-feed-meta">
        <span class="job-type-chip ${chipClass(j.job_type)}">${esc(j.job_type || 'Job')}</span>
        <span style="font-size:11px;color:var(--text-muted)">${j.location || ''}</span>
      </div>
    </div>
  `).join('');
}

/* ===================================================
   JOBS
=================================================== */
async function loadJobs() {
  try {
    const res = await fetch('/jobs/');
    if (!res.ok) throw new Error('Failed');
    allJobs = await res.json();
    renderJobs(allJobs);

    const badge = document.getElementById('jobs-count-badge');
    if (badge) badge.textContent = allJobs.length;
  } catch (err) {
    document.getElementById('jobs-grid').innerHTML =
      '<p style="color:#ef4444;padding:20px;grid-column:1/-1">Failed to load jobs. Is the server running?</p>';
  }
}

function renderJobs(jobs) {
  const grid  = document.getElementById('jobs-grid');
  const empty = document.getElementById('jobs-empty');
  if (!grid) return;

  if (!jobs || jobs.length === 0) {
    grid.innerHTML = '';
    grid.classList.add('hidden');
    empty.classList.remove('hidden');
    return;
  }

  grid.classList.remove('hidden');
  empty.classList.add('hidden');

  grid.innerHTML = jobs.map(j => `
    <div class="job-card" onclick="openJobModal(${j.id})" tabindex="0" role="button" aria-label="Open ${j.company} job details">
      <div class="job-card-header">
        <div class="company-avatar" style="${avatarStyle(j.company)}">${initials(j.company)}</div>
        <div>
          <div class="job-company-name">${esc(j.company || 'Unknown Company')}</div>
          <div class="job-role-name">${esc(j.role || 'Role not specified')}</div>
        </div>
      </div>
      <div class="job-card-chips">
        ${j.job_type ? `<span class="job-type-chip ${chipClass(j.job_type)}">${esc(j.job_type)}</span>` : ''}
        ${j.location ? `<span class="job-type-chip chip-default">📍 ${esc(j.location)}</span>` : ''}
        ${j.batch    ? `<span class="job-type-chip chip-default">Batch ${esc(j.batch)}</span>` : ''}
      </div>
      <div class="job-card-meta">
        <div class="meta-item">
          <span class="meta-key">CTC / Stipend</span>
          <span class="meta-val">${esc(j.ctc || j.stipend || '—')}</span>
        </div>
        <div class="meta-item">
          <span class="meta-key">Min. CGPA</span>
          <span class="meta-val">${esc(j.minimum_cgpa || '—')}</span>
        </div>
      </div>
      <div class="job-card-deadline">
        <span>Deadline</span>
        <span class="deadline-val">${esc(j.application_deadline || 'Not specified')}</span>
      </div>
    </div>
  `).join('');
}

function filterJobs() {
  const search    = (document.getElementById('job-search')?.value || '').toLowerCase();
  const batch     = (document.getElementById('job-batch')?.value || '').toLowerCase();
  const typeFilter = (document.getElementById('job-type-filter')?.value || '').toLowerCase();

  const filtered = allJobs.filter(j => {
    const matchSearch = !search ||
      (j.company || '').toLowerCase().includes(search) ||
      (j.role    || '').toLowerCase().includes(search);
    const matchBatch  = !batch  || (j.batch || '').toLowerCase().includes(batch);
    const matchType   = !typeFilter || (j.job_type || '').toLowerCase().includes(typeFilter);
    return matchSearch && matchBatch && matchType;
  });

  renderJobs(filtered);
}

function clearJobFilters() {
  ['job-search', 'job-batch'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  const sel = document.getElementById('job-type-filter');
  if (sel) sel.value = '';
  renderJobs(allJobs);
}

function handleGlobalSearch(val) {
  if (currentTab !== 'jobs') {
    switchTab('jobs', null);
  }
  const el = document.getElementById('job-search');
  if (el) { el.value = val; filterJobs(); }
}

/* ===================================================
   JOB MODAL
=================================================== */
async function openJobModal(jobId) {
  const job = allJobs.find(j => j.id === jobId);
  if (!job) {
    try {
      const res = await fetch(`/jobs/${jobId}`);
      if (!res.ok) { showToast('Job not found', 'error'); return; }
      const j = await res.json();
      renderJobModal(j);
    } catch { showToast('Failed to load job', 'error'); return; }
  } else {
    renderJobModal(job);
  }
  document.getElementById('job-modal').classList.remove('hidden');
}

function renderJobModal(j) {
  document.getElementById('job-modal-title').textContent = j.role || 'Job Details';
  document.getElementById('job-modal-company').textContent = j.company || '';

  const skills = (j.skills_required || []).map(s => `
    <span style="display:inline-block;background:rgba(37,99,235,0.1);border:1px solid rgba(37,99,235,0.2);
    color:var(--blue-300);font-size:12px;padding:3px 10px;border-radius:20px;margin:3px;">${esc(s)}</span>
  `).join('');

  const branches = (j.eligible_branches || []).join(', ') || '—';
  const process  = (j.selection_process || []).map((p,i) => `    <div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--border)">
      <span style="width:22px;height:22px;border-radius:50%;background:rgba(37,99,235,0.15);color:var(--blue-300);
      font-size:11px;font-weight:700;display:grid;place-items:center;flex-shrink:0">${i+1}</span>
      <span style="font-size:13px;color:var(--text-secondary)">${esc(p)}</span>
    </div>
  `).join('');

  document.getElementById('job-modal-body').innerHTML = `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:18px">
      ${metaBlock('Job Type',    j.job_type)}
      ${metaBlock('Location',    j.location)}
      ${metaBlock('CTC',         j.ctc)}
      ${metaBlock('Stipend',     j.stipend)}
      ${metaBlock('Min. CGPA',   j.minimum_cgpa)}
      ${metaBlock('Batch',       j.batch)}
      ${metaBlock('Eligible Branches', branches)}
      ${metaBlock('Deadline',    j.application_deadline)}
      ${metaBlock('Calendar',    j.calendar_synced ? '✅ Synced' : '⏳ Pending')}
    </div>
    ${j.job_description ? `
      <div style="margin-bottom:18px">
        <div class="ats-detail-label">Job Description</div>
        <div style="background:rgba(255,255,255,0.02);border:1px solid var(--border);border-radius:8px;
        padding:14px;font-size:13px;color:var(--text-secondary);line-height:1.7;max-height:200px;overflow-y:auto">
          ${esc(j.job_description)}
        </div>
      </div>` : ''}
    ${skills ? `<div style="margin-bottom:18px"><div class="ats-detail-label">Skills Required</div><div style="margin-top:8px">${skills}</div></div>` : ''}
    ${process ? `<div><div class="ats-detail-label">Selection Process</div><div style="margin-top:8px">${process}</div></div>` : ''}
    ${j.apply_url ? `
      <div style="margin-top:18px;padding-top:14px;border-top:1px solid var(--border)">
        <a href="${esc(j.apply_url)}" target="_blank" class="btn-primary" style="text-decoration:none;display:inline-flex">
          Apply Now ↗
        </a>
      </div>` : ''}
  `;
}

function metaBlock(label, val) {
  if (!val) return '';
  return `
    <div class="ats-detail-item">
      <div class="ats-detail-label">${esc(label)}</div>
      <div class="ats-detail-val">${esc(String(val))}</div>
    </div>`;
}

function closeJobModal() {
  document.getElementById('job-modal').classList.add('hidden');
}

/* ===================================================
   ATS MATCHER
=================================================== */
async function runAtsMatch() {
  const userId = document.getElementById('ats-user-id')?.value?.trim();
  const jobId  = document.getElementById('ats-job-id')?.value?.trim();
  const resumeId = document.getElementById("ats-resume-id").value.trim();
  if (!userId || !jobId) { showToast('Please enter both User ID and Job ID', 'error'); return; }

  const btn = document.getElementById('ats-match-btn');
  btn.disabled = true;
  btn.textContent = 'Analysing… (AI may take ~30s)';

  const controller = new AbortController();
  const timeoutId  = setTimeout(() => controller.abort(), 90_000);

  try {
    const res = await fetch(`/ats/match/${userId}/${jobId}/${resumeId}`, { method: 'POST', signal: controller.signal });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || 'Match failed');
    }
    const data = await res.json();
    clearTimeout(timeoutId);
    renderAtsResult(data);
    showToast('ATS match computed!', 'success');
  } catch (err) {
    clearTimeout(timeoutId);
    const msg = err.name === 'AbortError' ? 'Request timed out. Try again.' : err.message;
    showToast(msg, 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16"><circle cx="12" cy="12" r="9"/><path d="M9 12l2 2 4-4"/></svg> Analyze Match`;
  }
}

async function loadUserMatches() {
  const userId = document.getElementById('ats-view-user')?.value?.trim();
  if (!userId) { showToast('Enter a User ID', 'error'); return; }

  try {
    const res = await fetch(`/ats/resume/${userId}`);
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || 'Failed');
    }
    const matches = await res.json();
    renderMatchList(matches);
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function renderAtsResult(data) {
  const placeholder = document.getElementById('ats-result-placeholder');
  const content     = document.getElementById('ats-result-content');

  placeholder.classList.add('hidden');
  content.classList.remove('hidden');

  const score   = parseFloat(data.match_score || data.score || 0);
  const pct     = Math.round(score * (score <= 1 ? 100 : 1));
  const cls     = pct >= 70 ? 'score-good' : pct >= 45 ? 'score-mid' : 'score-low';
  const label   = pct >= 70 ? '🎯 Strong Match' : pct >= 45 ? '⚡ Moderate Match' : '⚠️ Weak Match';

  content.innerHTML = `
    <div class="ats-result-card">
      <div class="ats-score-banner ${cls}">
        <div class="score-number">${pct}%</div>
        <div class="score-label">${label}</div>
      </div>
      <div class="ats-detail-grid">
        ${metaBlock('User ID',  data.user_id)}
        ${metaBlock('Job ID',   data.job_id)}
        ${metaBlock('Match ID', data.id)}
        ${metaBlock('Computed', data.created_at ? new Date(data.created_at).toLocaleString('en-IN') : '—')}
      </div>
      ${data.matched_skills?.length ? `
        <div class="ats-detail-label" style="margin-bottom:8px">Matched Skills</div>
        <div>${data.matched_skills.map(s =>
          `<span style="display:inline-block;background:rgba(16,185,129,0.1);border:1px solid rgba(16,185,129,0.2);
          color:#34d399;font-size:12px;padding:3px 10px;border-radius:20px;margin:3px;">${esc(s)}</span>`
        ).join('')}</div>` : ''}
      ${data.missing_skills?.length ? `
        <div class="ats-detail-label" style="margin-top:14px;margin-bottom:8px">Missing Skills</div>
        <div>${data.missing_skills.map(s =>
          `<span style="display:inline-block;background:rgba(239,68,68,0.08);border:1px solid rgba(239,68,68,0.2);
          color:#ef4444;font-size:12px;padding:3px 10px;border-radius:20px;margin:3px;">${esc(s)}</span>`
        ).join('')}</div>` : ''}
      ${data.suggestions ? `
        <div class="ats-detail-label" style="margin-top:14px;margin-bottom:6px">AI Suggestions</div>
        <div style="background:rgba(255,255,255,0.02);border:1px solid var(--border);border-radius:8px;
        padding:14px;font-size:13px;color:var(--text-secondary);line-height:1.7">${esc(data.suggestions)}</div>` : ''}
    </div>
  `;
}

function renderMatchList(matches) {
  const placeholder = document.getElementById('ats-result-placeholder');
  const content     = document.getElementById('ats-result-content');
  placeholder.classList.add('hidden');
  content.classList.remove('hidden');

  if (!matches || matches.length === 0) {
    content.innerHTML = `<div class="ats-placeholder"><p class="empty-title">No matches found for this user.</p></div>`;
    return;
  }

  content.innerHTML = `
    <div class="ats-result-card">
      <div class="card-header">
        <h3 class="card-title">All Matches — ${matches.length} result${matches.length !== 1 ? 's' : ''}</h3>
      </div>
      <div style="display:flex;flex-direction:column;gap:10px">
        ${matches.map(m => {
          const score = parseFloat(m.match_score || m.score || 0);
          const pct   = Math.round(score * (score <= 1 ? 100 : 1));
          const cls   = pct >= 70 ? 'score-good' : pct >= 45 ? 'score-mid' : 'score-low';
          return `
            <div style="display:flex;align-items:center;gap:14px;padding:14px;border-radius:10px;
            border:1px solid var(--border);background:rgba(255,255,255,0.02)">
              <div class="ats-score-banner ${cls}" style="padding:10px 18px;margin:0;min-width:70px;text-align:center">
                <div style="font-size:22px;font-weight:800;font-family:'Space Grotesk',sans-serif">${pct}%</div>
              </div>
              <div>
                <div style="font-size:14px;font-weight:600;color:var(--text-primary)">Job #${m.job_id}</div>
                <div style="font-size:12px;color:var(--text-muted);margin-top:3px">Match ID: ${m.id}</div>
              </div>
            </div>`;
        }).join('')}
      </div>
    </div>`;
}

/* ===================================================
   RESUMES
=================================================== */
/* =====================================================
   RESUME LIBRARY: VAULTS + TAGS
===================================================== */

let allResumes = [];
let allVaults = [];
let selectedVault = 'All';
let currentResumeUserId = null;

function getResumeUserId() {
  return (
    currentResumeUserId ||
    document.getElementById('upload-user-id')?.value?.trim() ||
    ''
  );
}

function parseLabels(value) {
  return [...new Set(
    (value || '')
      .split(',')
      .map(x => x.trim())
      .filter(Boolean)
  )];
}async function loadResumes() {
  const el = document.getElementById('resumes-list');

  try {
    if (!Array.isArray(allUsers) || allUsers.length === 0) {
      await loadUsers();
    }

    const users = Array.isArray(allUsers) ? allUsers : [];

    if (!users.length) {
      allResumes = [];
      allVaults = [];
      renderVaults();
      renderResumeList([]);
      animateCount('stat-resumes-val', 0);
      return;
    }

    const responses = await Promise.all(users.map(async user => {
      if (user.id == null) return [];

      const res = await fetch(
        `/resumes/?user_id=${encodeURIComponent(user.id)}`
      );

      if (!res.ok) {
        const detail = await res.text();
        throw new Error(
          `Resume request for user ${user.id} failed (${res.status}): ${detail}`
        );
      }

      const data = await res.json();
      const rows = Array.isArray(data)
        ? data
        : (data.resumes || data.items || []);

      return rows.map(r => ({
        ...r,
        user_id: r.user_id ?? user.id
      }));
    }));

    allResumes = responses.flat();

    const counts = new Map();

    allResumes.forEach(r => {
      const name = (r.vault || 'My Resumes').trim() || 'My Resumes';
      counts.set(name, (counts.get(name) || 0) + 1);
    });

    allVaults = [...counts].map(([name, resume_count]) => ({
      name,
      resume_count
    }));

    if (selectedVault !== 'All' && !counts.has(selectedVault)) {
      selectedVault = 'All';
    }

    renderVaults();
    filterResumes();
    animateCount('stat-resumes-val', allResumes.length);
  } catch (err) {
    console.error('loadResumes error:', err);

    if (el) {
      el.innerHTML = `
        <p style="color:#ef4444;padding:12px">
          Could not load resumes: ${esc(err.message)}
        </p>`;
    }
  }
}

function renderVaults() {
  const el = document.getElementById('vault-list');
  if (!el) return;

  const items = [
    { name: 'All', resume_count: allResumes.length },
    ...allVaults
  ];

  el.innerHTML = items.map((v, i) => `
    <button
      class="vault-item ${selectedVault === v.name ? 'active' : ''}"
      data-vault-index="${i}"
      type="button"
    >
      <span class="vault-item-icon">▣</span>
      <span class="vault-item-name">${esc(v.name)}</span>
      <span class="vault-count">${Number(v.resume_count) || 0}</span>
    </button>
  `).join('');

  el.querySelectorAll('[data-vault-index]').forEach(button => {
    button.addEventListener('click', () => {
      const item = items[Number(button.dataset.vaultIndex)];
      if (item) selectVault(item.name);
    });
  });
}

function selectVault(name) {
  selectedVault = name;
  renderVaults();
  filterResumes();
}

function filterResumes() {
  const query = (
    document.getElementById('resume-search')?.value || ''
  ).toLowerCase();

  const filtered = allResumes.filter(r => {
    const matchesVault =
      selectedVault === 'All' ||
      (r.vault || 'My Resumes') === selectedVault;

    const labels = (r.labels || []).join(' ').toLowerCase();

    const matchesSearch =
      !query ||
      (r.file_name || '').toLowerCase().includes(query) ||
      labels.includes(query);

    return matchesVault && matchesSearch;
  });

  renderResumeList(filtered);
}

function renderResumeList(resumes) {
  const el = document.getElementById('resumes-list');
  if (!el) return;

  if (!resumes.length) {
    el.innerHTML = `
      <div class="resume-empty">
        No resumes found in this vault.
      </div>`;
    return;
  }

  el.innerHTML = resumes.map(r => {
    const labels = (r.labels || []).map(tag => `
      <span class="resume-tag">${esc(tag)}</span>
    `).join('');

    const vaultOptions = allVaults.map(v => `
      <option
        value="${esc(v.name)}"
        ${(r.vault || 'My Resumes') === v.name ? 'selected' : ''}
      >${esc(v.name)}</option>
    `).join('');

    return `
      <div class="resume-item resume-library-item">
        <div class="resume-icon">📄</div>

        <div class="resume-info">
          <div class="resume-filename">
            ${esc(r.file_name || 'resume.pdf')}
          </div>

          <div class="resume-meta">
            User #${esc(r.user_id)} ·
            ${r.created_at
              ? new Date(r.created_at).toLocaleDateString('en-IN')
              : ''}
            · ${esc(r.vault || 'My Resumes')}
          </div>

          <div class="resume-tags">
            ${labels || '<span class="resume-no-tags">No tags</span>'}
          </div>

          <div class="resume-item-controls">
            <select
              class="filter-select resume-vault-select"
              id="move-vault-${r.id}"
              aria-label="Move resume to vault"
            >
              ${vaultOptions}
            </select>

            <button
              class="btn-ghost small"
              onclick="moveResume(${r.id}, null, ${Number(r.user_id) || 0})"
            >Move</button>

            <button
              class="btn-ghost small"
              onclick="editResumeTags(${r.id}, ${Number(r.user_id) || 0})"
            >Edit tags</button>
          </div>
        </div>

        <button
          class="action-btn"
          title="Delete resume"
          onclick="deleteResume(${r.id}, ${Number(r.user_id) || 0})"
        >✕</button>
      </div>
    `;
  }).join('');
}

async function createVault() {
  const name = prompt('Enter a name for the new vault:');
  if (name === null) return;

  const vault = name.trim();

  if (!vault) {
    showToast('Vault name cannot be empty.', 'error');
    return;
  }

  if (vault.length > 100) {
    showToast('Vault name must be 100 characters or fewer.', 'error');
    return;
  }

  if (allVaults.some(v => v.name.toLowerCase() === vault.toLowerCase())) {
    showToast('This vault already exists.', 'error');
    return;
  }

  // Vaults are derived from resumes, so create one by moving a resume.
  if (!allResumes.length) {
    showToast('Upload a resume first to create a vault.', 'info');
    return;
  }

  const resumeId = prompt(
    `Enter the ID of the resume to place in "${vault}":\n` +
    allResumes.map(r => `${r.id}: ${r.file_name}`).join('\n')
  );

  if (resumeId === null) return;

  const resume = allResumes.find(r => r.id === Number(resumeId));

  if (!resume) {
    showToast('Invalid resume ID.', 'error');
    return;
  }

  await moveResume(resume.id, vault);
}

async function renameSelectedVault() {
  if (selectedVault === 'All') {
    showToast('Select a vault first.', 'error');
    return;
  }

  const newName = prompt('Enter the new vault name:', selectedVault);
  if (newName === null) return;

  const name = newName.trim();

  if (!name || name.length > 100) {
    showToast('Enter a valid vault name (1–100 characters).', 'error');
    return;
  }

  try {
    const userId = getResumeUserId();

    const res = await fetch(
      `/resumes/vaults/${encodeURIComponent(selectedVault)}?user_id=${encodeURIComponent(userId)}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ new_name: name })
      }
    );

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      throw new Error(data.detail || 'Could not rename vault');
    }

    selectedVault = name;
    showToast('Vault renamed', 'success');
    await loadResumes();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function moveResume(resumeId, vaultName = null, userId = null) {
  const resume = allResumes.find(r => Number(r.id) === Number(resumeId));
  if (!resume) return;

  const ownerId = userId ?? resume.user_id;
  const select = document.getElementById(`move-vault-${resumeId}`);

  const vault = vaultName || select?.value;

  if (!vault) {
    showToast('Select a destination vault.', 'error');
    return;
  }

  try {
    const res = await fetch(
      `/resumes/${resumeId}/vault?user_id=${encodeURIComponent(ownerId)}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ vault })
      }
    );

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      throw new Error(data.detail || 'Could not move resume');
    }

    showToast('Resume moved', 'success');
    await loadResumes();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function editResumeTags(resumeId, userId) {
  const resume = allResumes.find(r => Number(r.id) === Number(resumeId));
  if (!resume) return;

  const current = Array.isArray(resume.labels)
    ? resume.labels.join(', ')
    : '';

  const value = prompt('Enter comma-separated tags:', current);
  if (value === null) return;

  const labels = parseLabels(value);

  try {
    const res = await fetch(
      `/resumes/${resumeId}/labels/${encodeURIComponent(userId)}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ labels })
      }
    );

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      throw new Error(data.detail || 'Could not update tags');
    }

    showToast('Tags updated', 'success');
    await loadResumes();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function deleteResume(resumeId, userId) {
  if (!confirm('Are you sure you want to delete this resume?')) return;

  try {
    const res = await fetch(
      `/resumes/${resumeId}?user_id=${encodeURIComponent(userId)}`,
      { method: 'DELETE' }
    );

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      throw new Error(data.detail || 'Could not delete resume');
    }

    showToast('Resume deleted', 'success');
    await loadResumes();
    await loadDashboard();
  } catch (err) {
    showToast(err.message, 'error');
  }
}


async function uploadResume() {
  const fileInput = document.getElementById('resume-file');
  const userId = document.getElementById('upload-user-id')?.value?.trim();
  const btn = document.getElementById('upload-btn');
  const status = document.getElementById('upload-status');

  if (!userId) {
    showToast('Please enter a User ID', 'error');
    return;
  }

  if (!fileInput?.files?.length) {
    showToast('Please select a PDF resume', 'error');
    return;
  }

  const file = fileInput.files[0];

  if (!file.name.toLowerCase().endsWith('.pdf')) {
    showToast('Only PDF files are supported', 'error');
    return;
  }

  const formData = new FormData();
  formData.append('file', file);

  const vault = document.getElementById('upload-vault')?.value?.trim();
  if (vault) formData.append('vault', vault);

  const labels = parseLabels(
    document.getElementById('upload-labels')?.value || ''
  );
  labels.forEach(label => formData.append('labels', label));

  btn.disabled = true;
  btn.textContent = 'Uploading and parsing...';

  if (status) {
    status.classList.remove('hidden', 'error', 'success');
    status.textContent = 'Uploading resume...';
  }

  try {
    const res = await fetch(
      `/resumes/upload/${encodeURIComponent(userId)}`,
      {
        method: 'POST',
        body: formData
      }
    );

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      throw new Error(data.detail || `Upload failed (${res.status})`);
    }

    showToast('Resume uploaded and processed successfully!', 'success');

    if (status) {
      status.classList.add('success');
      status.textContent = 'Resume uploaded successfully!';
    }

    fileInput.value = '';

    const filename = document.getElementById('upload-filename');
    if (filename) filename.textContent = 'No file selected';

    await loadResumes();
    await loadDashboard();

  } catch (err) {
    console.error('Resume upload error:', err);

    showToast(err.message || 'Upload failed', 'error');

    if (status) {
      status.classList.add('error');
      status.textContent = err.message || 'Upload failed';
    }

  } finally {
    btn.disabled = false;
    btn.textContent = 'Upload & Parse';
  }
}

/* ===================================================
   USERS
=================================================== */
async function loadUsers() {
  const tbody = document.getElementById('users-tbody');

  try {
    if (tbody) {
      tbody.innerHTML = '<tr><td colspan="7" class="table-loading">Loading users…</td></tr>';
    }

    const res = await fetch('/users');

    if (!res.ok) {
      const detail = await res.text();
      throw new Error(`Users API returned ${res.status}: ${detail}`);
    }

    const payload = await res.json();

    allUsers = Array.isArray(payload)
      ? payload
      : (payload.users || payload.items || payload.data || []);

    if (!Array.isArray(allUsers)) {
      throw new Error('Unexpected /users response format.');
    }

    renderUsersTable(allUsers);
    animateCount('stat-users-val', allUsers.length);
  } catch (err) {
    console.error('loadUsers error:', err);

    if (tbody) {
      tbody.innerHTML = `
        <tr>
          <td colspan="7" style="color:#ef4444;padding:20px">
            Failed to load users: ${esc(err.message)}
          </td>
        </tr>`;
    }
  }
}

function renderUsersTable(users) {
  const tbody = document.getElementById('users-tbody');

  if (!tbody) {
    console.error('Missing #users-tbody in index.html');
    return;
  }

  if (!Array.isArray(users) || users.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" class="table-loading">
          No users found. Add a user to get started.
        </td>
      </tr>`;
    return;
  }

  tbody.innerHTML = users.map(u => `
    <tr>
      <td>${esc(u.id ?? '—')}</td>
      <td class="td-primary">${esc(u.name || u.full_name || '—')}</td>
      <td>${esc(u.email || '—')}</td>
      <td>${esc(u.branch || '—')}</td>
      <td>${esc(u.batch || '—')}</td>
      <td>${esc(u.cgpa != null ? String(u.cgpa) : '—')}</td>
      <td>
        <button
          class="action-btn"
          title="View ATS matches"
          onclick="viewUserAts(${Number(u.id) || 0})"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
               stroke-width="1.8" width="15" height="15">
            <circle cx="12" cy="12" r="9"/>
            <path d="M9 12l2 2 4-4"/>
          </svg>
        </button>
      </td>
    </tr>
  `).join('');
}

function viewUserAts(userId) {
  switchTab('ats', document.getElementById('nav-ats'));

  const el = document.getElementById('ats-view-user');

  if (el) {
    el.value = userId;
    loadUserMatches();
  }
}

function openUserModal() {
  document.getElementById('user-modal').classList.remove('hidden');
}

function closeUserModal() {
  document.getElementById('user-modal').classList.add('hidden');
}

async function createUser() {
  const name   = document.getElementById('u-name')?.value?.trim();
  const email  = document.getElementById('u-email')?.value?.trim();
  const branch = document.getElementById('u-branch')?.value?.trim();
  const batch  = document.getElementById('u-batch')?.value?.trim();
  const cgpa   = document.getElementById('u-cgpa')?.value?.trim();

  if (!name || !email) {
    showToast('Name and email are required', 'error');
    return;
  }

  try {
    const res = await fetch('/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        email,
        branch,
        batch,
        cgpa: cgpa ? parseFloat(cgpa) : null
      })
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || 'Failed to create user');
    }

    showToast('User created!', 'success');
    closeUserModal();

    await loadUsers();
    await loadResumes();
    await loadDashboard();

    ['u-name', 'u-email', 'u-branch', 'u-batch', 'u-cgpa'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
  } catch (err) {
    showToast(err.message, 'error');
  }
}

/* ===================================================
   LOGS
=================================================== */
async function loadLogs() {
  try {
    const res = await fetch('/logs-data');

    if (!res.ok) {
      loadLogsFromHtml();
      return;
    }

    const data = await res.json();

    setLog('log-out', 'out-lines', data.out || 'No output log yet.');
    setLog('log-err', 'err-lines', data.err || 'No error log yet.');
  } catch {
    loadLogsFromHtml();
  }
}

async function loadLogsFromHtml() {
  try {
    const res = await fetch('/status');
    if (!res.ok) throw new Error();

    const text = await res.text();
    const parser = new DOMParser();
    const doc = parser.parseFromString(text, 'text/html');
    const pre = doc.querySelector('pre');
    const content = pre ? pre.textContent : 'No log available.';

    setLog('log-out', 'out-lines', content);
    setLog('log-err', 'err-lines', 'See application output.');
  } catch {
    setLog('log-out', 'out-lines', 'Could not load logs. Check server.');
    setLog('log-err', 'err-lines', 'Could not load error log.');
  }
}

function setLog(logId, countId, content) {
  const el = document.getElementById(logId);
  const ct = document.getElementById(countId);

  if (!el) return;

  el.textContent = content;

  if (ct) {
    ct.textContent = content.split('\n').length + ' lines';
  }

  el.scrollTop = el.scrollHeight;
}

function clearLogs() {
  setLog('log-out', 'out-lines', '');
  setLog('log-err', 'err-lines', '');
}

/* ===================================================
   REFRESH ALL
=================================================== */
function refreshAll() {
  loadJobs();
  loadLogs();

  (async () => {
    await loadUsers();
    await loadResumes();
    await loadDashboard();
  })();

  checkSystemStatus();
  showToast('Refreshing all data…', 'info');
}

/* ===================================================
   TOAST NOTIFICATIONS
=================================================== */
function showToast(msg, type = 'info') {
  const container = document.getElementById('toast-container');

  if (!container) {
    console.log(`[${type}] ${msg}`);
    return;
  }

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;

  const icons = {
    success: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18"><circle cx="12" cy="12" r="10"/><path d="M9 12l2 2 4-4"/></svg>',
    error: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>'
  };

  toast.innerHTML = `
    ${icons[type] || icons.info}
    <span>${esc(msg)}</span>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.animation = 'toastIn 0.3s ease reverse';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

/* ===================================================
   UTILITIES
=================================================== */
function esc(str) {
  if (str == null) return '';

  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function escJs(str) {
  return String(str)
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/"/g, '\\"')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r');
}

function initials(str) {
  if (!str) return '?';

  const words = str.trim().split(/\s+/).filter(Boolean);

  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }

  return (words[0][0] + words[1][0]).toUpperCase();
}

const AVATAR_PALETTES = [
  ['#1d4ed8', '#3b82f6'],
  ['#0e7490', '#06b6d4'],
  ['#7c3aed', '#8b5cf6'],
  ['#065f46', '#10b981'],
  ['#92400e', '#f59e0b'],
  ['#be123c', '#f43f5e'],
  ['#1e3a5f', '#2563eb'],
  ['#134e4a', '#14b8a6']
];

function avatarStyle(company) {
  const idx = company
    ? (company.charCodeAt(0) + (company.charCodeAt(1) || 0)) % AVATAR_PALETTES.length
    : 0;

  const [from, to] = AVATAR_PALETTES[idx];

  return `background:linear-gradient(135deg,${from},${to});color:#fff;`;
}

function chipClass(type) {
  if (!type) return 'chip-default';

  const t = type.toLowerCase();

  if (t.includes('intern')) return 'chip-internship';
  if (t.includes('full') || t.includes('fte')) return 'chip-fulltime';
  if (t.includes('ppo')) return 'chip-ppo';

  return 'chip-default';
}

/* Close modals on overlay click */
document.addEventListener('click', e => {
  if (e.target.id === 'job-modal') closeJobModal();
  if (e.target.id === 'user-modal') closeUserModal();
});

/* Close modals on Escape */
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    closeJobModal();
    closeUserModal();
  }
});