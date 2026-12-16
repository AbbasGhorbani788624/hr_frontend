# نگاشت سریع Frontend → Backend

پایه tenant: `GET|POST|PATCH /api/companies/:companyId/...`  
پایه خارجی: `/api/evaluation/external/assignments/:assignmentId/...`  
کلاینت: `api` از `src/lib/api.ts` (baseURL شامل `/api`).

| حوزه UI | متدهای اصلی |
|---------|-------------|
| سلامت ماژول | `GET /evaluation/health` |
| کارتابل کارمند | `GET /evaluation/participation-assignments` |
| دوره | `GET/POST /evaluation-cycles`, `GET/PATCH .../:cycleId`, `GET .../activation-readiness`, `POST .../activate`, `POST .../participants/preview`, `POST .../participants` (reviewed pairs) |
| تخصیص | `GET/PATCH/DELETE /evaluation-assignments/:id` (DELETE only in DRAFT) |
| قالب | `GET/POST /evaluation-form-templates`, `GET/PATCH/PUT/POST publish .../:templateId` |
| اهداف | `GET .../goals`, `POST suggest-ai`, `PUT goals`, `POST submit-for-agreement`, `POST approve` |
| خودارزیابی | `GET/POST generate`, `PATCH responses`, `POST submit` |
| during | `GET/POST interactions`, `GET/POST evidence`, `PATCH evidence/:id` |
| final | `GET/POST generate`, `PATCH responses`, `POST submit`, `POST bootstrap` |
| خارجی ادمین | `POST external-access`, `POST external-access/revoke` |
| خارجی مهمان | `GET/PATCH/POST final-form...` + header `Bearer token` |
| تحلیل | `POST analysis/run`, `GET analysis`, `GET result`, `POST result/publish` |
| cron | `POST /evaluation/process-phase-schedule` |

جزئیات و کدهای خطا: `backend/docs/evaluation-360-phases/API.md`