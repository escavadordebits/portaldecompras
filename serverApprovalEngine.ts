import fs from 'fs';
import path from 'path';
import * as XLSX from 'xlsx';

export interface ApprovalPerson {
  id: number;
  code: string;
  name: string;
  email: string;
}

export interface ApprovalStageRule {
  stageCode: number;
  stageName: string;
  approvers: ApprovalPerson[];
}

export interface ApprovalModelRule {
  code: number;
  name: string;
  description: string;
  active: boolean;
  stages: ApprovalStageRule[];
  authors: ApprovalPerson[];
}

export interface LineApproverDecision {
  stageCode: number;
  stageName: string;
  approverId: number;
  approverCode: string;
  approverName: string;
  approverEmail: string;
  status: 'W' | 'Y' | 'N';
  approvedBy?: string | null;
  approvedAt?: string | null;
  remarks?: string | null;
}

export interface PortalApprovalLine {
  lineNum: number;
  itemCode: string;
  itemDescription: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  costCenter: string; // CostingCode3 (e.g. OPER_OFF, ADM, TI, FIN, etc.)
  branch: string; // CostingCode2 (MATRIZ, MACAE)
  project: string; // CostingCode4
  modelCode: number;
  modelName: string;
  modelDescription: string;
  requiredApprovers: LineApproverDecision[];
}

export interface SapMarketingObjectMeta {
  objType: string;               // '1470000113' | '540000006' | '22' | '20' | '21' | '18' | '19' | '204' | '69' | '112'
  tableName: string;             // 'OPRQ' | 'OPQT' | 'OPOR' | 'OPDN' | 'ORPD' | 'OPCH' | 'ORPC' | 'ODPO' | 'OIPF' | 'ODRF'
  linesTableName: string;        // 'PRQ1' | 'PQT1' | 'POR1' | 'PDN1' | 'RPD1' | 'PCH1' | 'RPC1' | 'DPO1' | 'IPF1' | 'DRF1'
  docObjectCode: string;         // 'oPurchaseRequests' | 'oPurchaseQuotations' | 'oPurchaseOrders' | ...
  serviceLayerEndpoint: string;  // 'PurchaseRequests' | 'PurchaseQuotations' | 'PurchaseOrders' | ...
  labelPt: string;               // Documento em Português
}

export const SAP_MARKETING_OBJECTS_CATALOG: SapMarketingObjectMeta[] = [
  {
    objType: '1470000113',
    tableName: 'OPRQ',
    linesTableName: 'PRQ1',
    docObjectCode: 'oPurchaseRequest',
    serviceLayerEndpoint: 'PurchaseRequests',
    labelPt: 'Solicitação de compra'
  },
  {
    objType: '540000006',
    tableName: 'OPQT',
    linesTableName: 'PQT1',
    docObjectCode: '540000006',
    serviceLayerEndpoint: 'PurchaseQuotations',
    labelPt: 'Oferta de compra (Cotação)'
  },
  {
    objType: '22',
    tableName: 'OPOR',
    linesTableName: 'POR1',
    docObjectCode: 'oPurchaseOrders',
    serviceLayerEndpoint: 'PurchaseOrders',
    labelPt: 'Pedido de compra'
  },
  {
    objType: '20',
    tableName: 'OPDN',
    linesTableName: 'PDN1',
    docObjectCode: 'oPurchaseDeliveryNotes',
    serviceLayerEndpoint: 'PurchaseDeliveryNotes',
    labelPt: 'Recebimento de mercadorias'
  },
  {
    objType: '21',
    tableName: 'ORPD',
    linesTableName: 'RPD1',
    docObjectCode: 'oPurchaseReturns',
    serviceLayerEndpoint: 'PurchaseReturns',
    labelPt: 'Devolução de mercadorias'
  },
  {
    objType: '18',
    tableName: 'OPCH',
    linesTableName: 'PCH1',
    docObjectCode: 'oPurchaseInvoices',
    serviceLayerEndpoint: 'PurchaseInvoices',
    labelPt: 'Nota fiscal de entrada'
  },
  {
    objType: '19',
    tableName: 'ORPC',
    linesTableName: 'RPC1',
    docObjectCode: 'oPurchaseCreditNotes',
    serviceLayerEndpoint: 'PurchaseCreditNotes',
    labelPt: 'Dev. nota fiscal de entrada'
  },
  {
    objType: '204',
    tableName: 'ODPO',
    linesTableName: 'DPO1',
    docObjectCode: 'oPurchaseDownPayments',
    serviceLayerEndpoint: 'PurchaseDownPayments',
    labelPt: 'Solicitação de adiantamento para fornecedor / Adiantamento para fornecedor'
  },
  {
    objType: '69',
    tableName: 'OIPF',
    linesTableName: 'IPF1',
    docObjectCode: 'oLandedCosts',
    serviceLayerEndpoint: 'LandedCosts',
    labelPt: 'Despesas de importação'
  },
  {
    objType: '112',
    tableName: 'ODRF',
    linesTableName: 'DRF1',
    docObjectCode: 'oDrafts',
    serviceLayerEndpoint: 'Drafts',
    labelPt: 'Esboço de documento'
  }
];

export function resolveMarketingObjectMeta(input?: string | number | null, fallbackInput?: string | number | null): SapMarketingObjectMeta {
  const candidates = [input, fallbackInput]
    .map(v => String(v ?? '').trim())
    .filter(Boolean);

  for (const raw of candidates) {
    const upper = raw.toUpperCase();
    // Do not resolve to 112 (oDrafts) if a more specific target object code is available in fallbackInput
    if ((upper === '112' || upper === 'ODRF' || upper === 'ODRAFTS' || upper === 'DRAFTS') && candidates.length > 1 && raw === candidates[0]) {
      continue;
    }
    const exact = SAP_MARKETING_OBJECTS_CATALOG.find(
      m =>
        m.objType.toUpperCase() === upper ||
        m.docObjectCode.toUpperCase() === upper ||
        m.tableName.toUpperCase() === upper ||
        m.linesTableName.toUpperCase() === upper ||
        m.serviceLayerEndpoint.toUpperCase() === upper
    );
    if (exact) return exact;

    if (upper.includes('PURCHASEREQUEST') || upper.includes('OPRQ') || upper.includes('SOLICIT')) {
      return SAP_MARKETING_OBJECTS_CATALOG[0]; // 1470000113
    }
    if (upper.includes('PURCHASEQUOTATION') || upper.includes('OPQT') || upper.includes('OFERTA') || upper.includes('COTAC')) {
      return SAP_MARKETING_OBJECTS_CATALOG[1]; // 540000006
    }
    if (upper.includes('PURCHASEORDER') || upper.includes('OPOR')) {
      return SAP_MARKETING_OBJECTS_CATALOG[2]; // 22
    }
    if (upper.includes('DELIVERYNOTE') || upper.includes('OPDN') || upper.includes('RECEBIMENTO')) {
      return SAP_MARKETING_OBJECTS_CATALOG[3]; // 20
    }
    if (upper.includes('PURCHASERETURN') || upper.includes('ORPD') || (upper.includes('DEVOLU') && !upper.includes('NOTA'))) {
      return SAP_MARKETING_OBJECTS_CATALOG[4]; // 21
    }
    if (upper.includes('PURCHASEINVOICE') || upper.includes('OPCH') || upper.includes('NOTA FISCAL DE ENTRADA')) {
      return SAP_MARKETING_OBJECTS_CATALOG[5]; // 18
    }
    if (upper.includes('CREDITNOTE') || upper.includes('ORPC') || upper.includes('DEV. NOTA')) {
      return SAP_MARKETING_OBJECTS_CATALOG[6]; // 19
    }
    if (upper.includes('DOWNPAYMENT') || upper.includes('ODPO') || upper.includes('ADIANTAMENTO')) {
      return SAP_MARKETING_OBJECTS_CATALOG[7]; // 204
    }
    if (upper.includes('LANDEDCOST') || upper.includes('OIPF') || upper.includes('IMPORTA')) {
      return SAP_MARKETING_OBJECTS_CATALOG[8]; // 69
    }
  }

  // Default to Purchase Order (22 - OPOR) if unspecified
  return SAP_MARKETING_OBJECTS_CATALOG[2];
}

export interface PortalApprovalRecord {
  id: string; // U_ExternalApprovalId, e.g. PORTAL-APR-46861
  code: number; // Numeric workflow ID for UI display
  draftDocEntry: number;
  draftDocNum?: number | null;
  draftObjectType?: string; // '112' (ODRF - Esboço de documento)
  draftTable?: string; // 'ODRF'
  objectType: string; // '1470000113' | '540000006' | '22' | '20' | '21' | '18' | '19' | '204' | '69'
  targetTable?: string; // 'OPRQ' | 'OPQT' | 'OPOR' | 'OPDN' | 'ORPD' | 'OPCH' | 'ORPC' | 'ODPO' | 'OIPF'
  docObjectCode: string; // 'oPurchaseRequests' | 'oPurchaseQuotations' | 'oPurchaseOrders' | ...
  companyDB?: string; // Database where the draft was created (e.g. SBO_QUALITECH_QAS or SBO_QUALITECH)
  objectTypeLabel?: string; // Nome em Português
  origin: 'PORTAL' | 'SAP_DESKTOP';
  status: 'W' | 'Y' | 'N';
  creationDate: string;
  creationTime: string;
  authorId?: number;
  authorCode?: string;
  authorName: string;
  authorEmail: string;
  cardCode: string;
  cardName: string;
  docTotal: number;
  bplId?: number | null;
  bplName?: string;
  comments: string;
  lines: PortalApprovalLine[];
  convertedDocEntry?: number | null;
  convertedDocNum?: number | null;
  convertedAt?: string | null;
  conversionMethod?: string | null;
  draftPayload?: any;
}

interface ParsedRulesCatalog {
  modelsByCode: Map<number, ApprovalModelRule>;
  modelsByName: Map<string, ApprovalModelRule>;
  modelsList: ApprovalModelRule[];
  authorsById: Map<number, ApprovalPerson>;
  authorsList: ApprovalPerson[];
  approversById: Map<number, ApprovalPerson>;
  approversList: ApprovalPerson[];
  stagesByCode: Map<number, string>;
}

let cachedCatalog: ParsedRulesCatalog | null = null;
const inFlightConversions = new Set<number>();
let inMemoryApprovalsStore: PortalApprovalRecord[] = [];

const isServerless = Boolean(process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.LAMBDA_TASK_ROOT);
const STORAGE_DIR = isServerless ? '/tmp' : path.join(process.cwd(), 'data');
const STORAGE_FILE = path.join(STORAGE_DIR, 'portal_approvals.json');

export function loadApprovalRulesCatalog(): ParsedRulesCatalog {
  if (cachedCatalog) return cachedCatalog;

  const candidatePaths = [
    path.join(process.cwd(), 'artefatos', 'regrasdeaprovacao.xlsx'),
    path.join(process.env.LAMBDA_TASK_ROOT || '/var/task', 'artefatos', 'regrasdeaprovacao.xlsx')
  ];
  const excelPath = candidatePaths.find(p => fs.existsSync(p)) || candidatePaths[0];
  const modelsByCode = new Map<number, ApprovalModelRule>();
  const modelsByName = new Map<string, ApprovalModelRule>();
  const authorsById = new Map<number, ApprovalPerson>();
  const approversById = new Map<number, ApprovalPerson>();
  const stagesByCode = new Map<number, string>();

  if (!fs.existsSync(excelPath)) {
    console.warn('regrasdeaprovacao.xlsx not found at:', excelPath);
    cachedCatalog = {
      modelsByCode,
      modelsByName,
      modelsList: [],
      authorsById,
      authorsList: [],
      approversById,
      approversList: [],
      stagesByCode
    };
    return cachedCatalog;
  }

  const xlsxLib: any = (XLSX as any).default || XLSX;
  const fileBuffer = fs.readFileSync(excelPath);
  const wb = xlsxLib.read(fileBuffer, { type: 'buffer' });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const rows: any[][] = xlsxLib.utils.sheet_to_json(sheet, { header: 1, defval: '' });

  const templateDescriptions = new Map<string, { desc: string; active: boolean }>();
  for (let i = 1; i <= 156 && i < rows.length; i++) {
    const [nome, desc, , , ativo] = rows[i];
    if (nome && String(nome).trim()) {
      templateDescriptions.set(String(nome).trim(), {
        desc: String(desc || '').trim(),
        active: String(ativo || 'Y').trim().toUpperCase() === 'Y'
      });
    }
  }

  const tempStagesMap = new Map<number, Map<number, { stageName: string; approvers: Map<number, ApprovalPerson> }>>();
  const tempAuthorsMap = new Map<number, Map<number, ApprovalPerson>>();

  for (let i = 158; i < rows.length; i++) {
    const row = rows[i];
    if (!row || !row[0]) continue;
    const code = Number(row[0]);
    const name = String(row[1] || '').trim();
    if (isNaN(code) || !name) continue;

    const idAutor = Number(row[2]);
    const codAutor = String(row[3] || '').trim();
    const nomeAutor = String(row[4] || '').trim();
    const emailAutor = String(row[5] || '').trim();

    const codEtapa = Number(row[6]);
    const nomeEtapa = String(row[7] || '').trim();
    const idAprov = Number(row[8]);
    const codAprov = String(row[9] || '').trim();
    const nomeAprov = String(row[10] || '').trim();
    const emailAprov = String(row[11] || '').trim();

    if (!modelsByCode.has(code)) {
      const meta = templateDescriptions.get(name);
      const modelObj: ApprovalModelRule = {
        code,
        name,
        description: meta?.desc || inferDescriptionFromModelName(name),
        active: meta?.active ?? true,
        stages: [],
        authors: []
      };
      modelsByCode.set(code, modelObj);
      modelsByName.set(name.toUpperCase(), modelObj);
      tempStagesMap.set(code, new Map());
      tempAuthorsMap.set(code, new Map());
    }

    if (idAutor && nomeAutor && !nomeAutor.toUpperCase().includes('DESATIVADO')) {
      const authorPerson: ApprovalPerson = {
        id: idAutor,
        code: codAutor,
        name: nomeAutor,
        email: emailAutor
      };
      authorsById.set(idAutor, authorPerson);
      tempAuthorsMap.get(code)?.set(idAutor, authorPerson);
    }

    if (codEtapa && nomeEtapa) {
      stagesByCode.set(codEtapa, nomeEtapa);
    }

    if (codEtapa && idAprov && nomeAprov && !nomeAprov.toUpperCase().includes('DESATIVADO')) {
      const approverPerson: ApprovalPerson = {
        id: idAprov,
        code: codAprov,
        name: nomeAprov,
        email: emailAprov
      };
      approversById.set(idAprov, approverPerson);

      const mStages = tempStagesMap.get(code)!;
      if (!mStages.has(codEtapa)) {
        mStages.set(codEtapa, { stageName: nomeEtapa, approvers: new Map() });
      }
      mStages.get(codEtapa)!.approvers.set(idAprov, approverPerson);
    }
  }

  for (const [code, model] of modelsByCode.entries()) {
    const stMap = tempStagesMap.get(code);
    if (stMap) {
      model.stages = Array.from(stMap.entries()).map(([stageCode, st]) => ({
        stageCode,
        stageName: st.stageName,
        approvers: Array.from(st.approvers.values())
      }));
    }
    const auMap = tempAuthorsMap.get(code);
    if (auMap) {
      model.authors = Array.from(auMap.values());
    }
  }

  const modelsList = Array.from(modelsByCode.values()).sort((a, b) => a.name.localeCompare(b.name));
  const authorsList = Array.from(authorsById.values()).sort((a, b) => a.name.localeCompare(b.name));
  const approversList = Array.from(approversById.values()).sort((a, b) => a.name.localeCompare(b.name));

  cachedCatalog = {
    modelsByCode,
    modelsByName,
    modelsList,
    authorsById,
    authorsList,
    approversById,
    approversList,
    stagesByCode
  };
  return cachedCatalog;
}

function inferDescriptionFromModelName(name: string): string {
  const upper = name.toUpperCase();
  if (upper.startsWith('NFAD ')) {
    return upper.includes('[F]') || upper.endsWith(' F') ? 'Adiantamento - MACAÉ' : 'Adiantamento';
  }
  if (upper.startsWith('NF ')) {
    return upper.includes('[F]') ? 'Nota Fiscal de Entrada - MACAÉ' : 'Nota Fiscal de Entrada';
  }
  return upper.includes('[F]') ? 'Pedidos de Compra - MACAÉ' : 'Pedidos de Compra';
}

// Normalize Cost Center code from line CostingCode3 / CostingCode4
function normalizeCostCenterKey(rawCostCenter: string): string {
  const clean = String(rawCostCenter || 'OPER_OFF').toUpperCase().trim();
  if (clean.includes('OPER_OFF') || clean.includes('OPEROFF') || clean.includes('OPOFF') || clean === 'OFFSHORE') return 'OPEROFF';
  if (clean.includes('OPER_ON') || clean.includes('OPERON') || clean === 'ONSHORE') return 'OPERON';
  if (clean.includes('DIR_REG') || clean.includes('DIRREG')) return 'DIR_REG';
  if (clean.startsWith('ADM')) return 'ADM';
  if (clean.startsWith('COM')) return 'COM';
  if (clean.startsWith('DIR')) return 'DIR';
  if (clean.startsWith('FIN')) return 'FIN';
  if (clean.startsWith('MAT')) return 'MAT';
  if (clean.startsWith('QC') || clean.startsWith('QUAL')) return 'QC';
  if (clean.startsWith('QSMS') || clean.startsWith('SMS') || clean.startsWith('HSE')) return 'QSMS';
  if (clean.startsWith('RH') || clean.startsWith('DP')) return 'RH';
  if (clean.startsWith('SUPRI') || clean.startsWith('COMPRA')) return 'SUPRI';
  if (clean.startsWith('TI') || clean.startsWith('INFO')) return 'TI';
  if (clean.startsWith('PER')) return 'PER';
  if (clean.startsWith('ENG')) return 'ENG';
  if (clean.startsWith('JUR')) return 'JUR';
  if (clean.startsWith('MKT') || clean.startsWith('MARK')) return 'MKT';
  if (clean.startsWith('PMO')) return 'PMO';
  if (clean.startsWith('INOV')) return 'INOV';
  if (clean.startsWith('TREIN')) return 'TREIN';
  if (clean.startsWith('BASE')) return 'BASE';
  return clean;
}

// Match a single line to the exact model in regrasdeaprovacao.xlsx based on DocType, Cost Center, Branch, Value, and Author Email
export function resolveApprovalModelForLine(
  objectType: string,
  costCenterRaw: string,
  branchRaw: string,
  amountForBracket: number,
  authorEmail?: string
): ApprovalModelRule {
  const catalog = loadApprovalRulesCatalog();
  const meta = resolveMarketingObjectMeta(objectType);
  const cc = normalizeCostCenterKey(costCenterRaw);
  const isMacae = String(branchRaw || '').toUpperCase().includes('MACA') || String(branchRaw) === '3';
  const bracket: '0_10' | '10_100' | 'OVER_100' =
    amountForBracket <= 10000 ? '0_10' : amountForBracket <= 100000 ? '10_100' : 'OVER_100';

  const isDownPayment = meta.objType === '204';
  const isInvoice = meta.objType === '18' || meta.objType === '19';

  const candidates = catalog.modelsList.filter(m => {
    const upperName = m.name.toUpperCase();
    if (isDownPayment) {
      return upperName.startsWith('NFAD ');
    }
    if (isInvoice) {
      return upperName.startsWith('NF ') && !upperName.startsWith('NFAD ');
    }
    return !upperName.startsWith('NF ') && !upperName.startsWith('NFAD ');
  });

  // Filter by Cost Center
  const ccMatches = candidates.filter(m => {
    const upper = m.name.toUpperCase().replace(/^NFAD\s+/, '').replace(/^NF\s+/, '');
    if (cc === 'DIR_REG') return upper.startsWith('DIR_REG') || upper.startsWith('DIRREG');
    if (cc === 'DIR') return upper.startsWith('DIR ') || upper.startsWith('DIR ENTRE');
    if (cc === 'OPEROFF') return upper.startsWith('OPEROFF') || upper.startsWith('OPOFF');
    if (cc === 'OPERON') return upper.startsWith('OPERON');
    return upper.startsWith(cc + ' ');
  });

  const pool = ccMatches.length > 0 ? ccMatches : candidates;

  // Filter by Value Bracket
  const bracketMatches = pool.filter(m => {
    const upper = m.name.toUpperCase();
    if (bracket === '0_10') {
      return upper.includes('0 A 10') || upper.includes('0 - 10') || upper.includes('ATE 10K') || upper.includes('0K E 10K');
    }
    if (bracket === '10_100') {
      return upper.includes('10K A 100') || upper.includes('10 A 100') || upper.includes('10 - 100') || upper.includes('10K E 100K') || upper.includes('10K ATE 100K') || upper.includes('10 100');
    }
    return upper.includes('ACIMA') || upper.includes('ACIM') || upper.includes('ACI ') || upper.includes('MAIOR QUE 100K') || upper.includes('ACIMA 10K');
  });

  const bracketPool = bracketMatches.length > 0 ? bracketMatches : pool;

  // Filter by Branch ([F] when Macaé, non-[F] when Matriz)
  const branchMatches = bracketPool.filter(m => {
    const isModelMacae = m.name.toUpperCase().includes('[F]') || m.name.toUpperCase().endsWith(' F');
    return isMacae ? isModelMacae : !isModelMacae;
  });
  const branchPool = branchMatches.length > 0 ? branchMatches : bracketPool;

  // Prioritize model where the logged-in author's email is explicitly registered in model.authors
  const cleanAuthorEmail = String(authorEmail || '').trim().toLowerCase();
  if (cleanAuthorEmail) {
    const authorMatch = branchPool.find(m =>
      m.authors.some(a => isEmailAuthorizedForStage(cleanAuthorEmail, a.email))
    );
    if (authorMatch) return authorMatch;
  }

  if (branchPool.length > 0) return branchPool[0];

  // Fallback default rule if none matched
  return (
    catalog.modelsByName.get('OPEROFF 0 A 10K (N)') ||
    catalog.modelsList[0] || {
      code: 412,
      name: 'OPEROFF 0 a 10k (N)',
      description: 'Pedidos de Compra (N)',
      active: true,
      stages: [
        {
          stageCode: 26,
          stageName: 'GERENTE OPERACIONAL',
          approvers: [{ id: 54, code: 'Gerente_Operações', name: 'Fabio Sousa', email: 'fabio.sousa@qualitechirm.com' }]
        }
      ],
      authors: []
    }
  );
}

export function buildPortalApprovalLines(
  objectType: string,
  headerData: any,
  rawLines: any[],
  authorEmail?: string
): { lines: PortalApprovalLine[]; docTotal: number } {
  let docTotal = 0;
  const computedLines = (rawLines || []).map((l: any, idx: number) => {
    const qty = Number(l.Quantity) || 1;
    const price = Number(l.UnitPrice ?? l.Price) || 0;
    const lineTotal = qty * price;
    docTotal += lineTotal;
    return { raw: l, idx, qty, price, lineTotal };
  });

  const effectiveDocTotal = Number(headerData?.DocTotal) || docTotal;
  const effectiveAuthorEmail = authorEmail || headerData?.RequesterEmail || '';

  const lines: PortalApprovalLine[] = computedLines.map(({ raw, idx, qty, price, lineTotal }) => {
    const costCenter = String(raw.CostingCode3 || raw.CostingCode4 || headerData?.CostingCode3 || 'OPER_OFF').trim();
    const branch = String(
      raw.CostingCode2 ||
        (headerData?.BPL_IDAssignedToInvoice === 3 || headerData?.BPLID === 3 ? 'MACAE' : 'MATRIZ')
    ).trim();
    const project = String(raw.CostingCode4 || raw.ProjectCode || 'BASE').trim();

    // Evaluate bracket using line total (or document total if line has same cost center)
    const bracketAmount = Math.max(lineTotal, effectiveDocTotal);
    const matchedModel = resolveApprovalModelForLine(objectType, costCenter, branch, bracketAmount, effectiveAuthorEmail);

    const requiredApprovers: LineApproverDecision[] = matchedModel.stages.map(st => {
      const primaryApprover = st.approvers[0] || {
        id: 54,
        code: 'Aprovador',
        name: st.stageName,
        email: ''
      };
      return {
        stageCode: st.stageCode,
        stageName: st.stageName,
        approverId: primaryApprover.id,
        approverCode: primaryApprover.code,
        approverName: st.approvers.map(a => a.name).join(' / ') || primaryApprover.name,
        approverEmail: st.approvers.map(a => a.email).filter(Boolean).join(', '),
        status: 'W',
        approvedBy: null,
        approvedAt: null,
        remarks: null
      };
    });

    return {
      lineNum: raw.LineNum !== undefined ? Number(raw.LineNum) : idx,
      itemCode: raw.ItemCode || '',
      itemDescription: raw.ItemDescription || raw.ItemName || raw.Dscription || raw.ItemCode || `Item ${idx + 1}`,
      quantity: qty,
      unitPrice: price,
      lineTotal,
      costCenter,
      branch,
      project,
      modelCode: matchedModel.code,
      modelName: matchedModel.name,
      modelDescription: matchedModel.description,
      requiredApprovers
    };
  });

  return { lines, docTotal: effectiveDocTotal };
}

export function isServiceAccountName(value?: string | null): boolean {
  const normalized = String(value || '').trim().toLowerCase();
  return normalized === 'b1i' || normalized === 'alertsvc';
}

export function formatNameFromEmail(email?: string | null): string {
  const raw = String(email || '').trim();
  if (!raw || !raw.includes('@')) return '';
  const local = raw.split('@')[0];
  return local
    .split(/[._-]+/)
    .filter(Boolean)
    .map(part => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');
}

export function resolveRealPersonName(
  candidates: Array<string | null | undefined>,
  email?: string | null
): string {
  const emailLower = String(email || '').trim().toLowerCase();

  // 1. Prefer explicit non-service-account, non-email name from candidates
  for (const cand of candidates) {
    const str = String(cand || '').trim();
    if (!str || isServiceAccountName(str)) continue;
    if (!str.includes('@')) return str;
  }

  // 2. Lookup by email in Approval Rules catalog (authors & approvers)
  if (emailLower) {
    const catalog = loadApprovalRulesCatalog();
    const matched =
      catalog.authorsList.find(a => String(a.email || '').trim().toLowerCase() === emailLower) ||
      catalog.approversList.find(a => String(a.email || '').trim().toLowerCase() === emailLower);
    if (matched?.name && !isServiceAccountName(matched.name)) {
      return matched.name;
    }
    const formatted = formatNameFromEmail(emailLower);
    if (formatted && !isServiceAccountName(formatted)) {
      return formatted;
    }
  }

  return '';
}

function sanitizeApprovalRecord(rec: PortalApprovalRecord): PortalApprovalRecord {
  if (!rec) return rec;
  const email = rec.authorEmail || rec.draftPayload?.RequesterEmail || '';
  const resolvedAuthor = resolveRealPersonName(
    [rec.authorName, rec.draftPayload?.RequesterName, rec.cardName],
    email
  );
  if (resolvedAuthor) {
    if (!rec.authorName || isServiceAccountName(rec.authorName)) {
      rec.authorName = resolvedAuthor;
    }
    if (!rec.cardName || isServiceAccountName(rec.cardName)) {
      rec.cardName = resolvedAuthor;
    }
    if (rec.draftPayload && typeof rec.draftPayload === 'object') {
      if (isServiceAccountName(rec.draftPayload.RequesterName) || !rec.draftPayload.RequesterName) {
        rec.draftPayload.RequesterName = resolvedAuthor;
      }
      if (isServiceAccountName(rec.draftPayload.Requester)) {
        rec.draftPayload.Requester = resolvedAuthor;
      }
      if (isServiceAccountName(rec.draftPayload.CardName)) {
        rec.draftPayload.CardName = resolvedAuthor;
      }
      if (!rec.draftPayload.RequesterEmail && email) {
        rec.draftPayload.RequesterEmail = email;
      }
    }
  }
  return rec;
}

export function readPortalApprovalsStore(): PortalApprovalRecord[] {
  try {
    if (!fs.existsSync(STORAGE_FILE)) return inMemoryApprovalsStore.map(sanitizeApprovalRecord);
    const raw = fs.readFileSync(STORAGE_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      inMemoryApprovalsStore = parsed.map(sanitizeApprovalRecord);
      return inMemoryApprovalsStore;
    }
    return inMemoryApprovalsStore.map(sanitizeApprovalRecord);
  } catch (e) {
    console.warn('Error reading portal_approvals.json:', e);
    return inMemoryApprovalsStore.map(sanitizeApprovalRecord);
  }
}

export function writePortalApprovalsStore(records: PortalApprovalRecord[]): void {
  inMemoryApprovalsStore = records;
  try {
    if (!fs.existsSync(STORAGE_DIR)) {
      fs.mkdirSync(STORAGE_DIR, { recursive: true });
    }
    fs.writeFileSync(STORAGE_FILE, JSON.stringify(records, null, 2), 'utf8');
  } catch (e) {
    try {
      fs.writeFileSync('/tmp/portal_approvals.json', JSON.stringify(records, null, 2), 'utf8');
    } catch (tmpErr) {
      console.warn('Fallback to in-memory approvals store:', tmpErr);
    }
  }
}

export function registerPortalDraftApproval(params: {
  draftDocEntry: number;
  draftDocNum?: number | null;
  objectType: string;
  docObjectCode: string;
  companyDB?: string;
  authorEmail?: string;
  authorName?: string;
  headerData: any;
  rawLines: any[];
  draftPayload: any;
}): PortalApprovalRecord {
  const catalog = loadApprovalRulesCatalog();
  const store = readPortalApprovalsStore();
  const meta = resolveMarketingObjectMeta(params.objectType, params.docObjectCode || params.headerData?.DocObjectCode);

  const emailLower = String(params.authorEmail || params.headerData?.RequesterEmail || '').toLowerCase().trim();
  const matchedAuthor = catalog.authorsList.find(
    a => (emailLower && isEmailAuthorizedForStage(emailLower, a.email)) ||
      (params.authorName && a.name.toLowerCase().includes(params.authorName.toLowerCase()))
  );

  // Check if already exists for this draftDocEntry
  const existingIdx = store.findIndex(r => r.draftDocEntry === Number(params.draftDocEntry));
  if (existingIdx !== -1) {
    const existing = store[existingIdx];
    let updated = false;
    // Repair or enrich metadata if existing record had generic/wrong objectType or missing author
    if (existing.objectType !== meta.objType || existing.docObjectCode !== meta.docObjectCode || !existing.targetTable) {
      existing.objectType = meta.objType;
      existing.docObjectCode = meta.docObjectCode;
      existing.targetTable = meta.tableName;
      existing.objectTypeLabel = meta.labelPt;
      existing.draftObjectType = '112';
      existing.draftTable = 'ODRF';
      updated = true;
    }
    if (!existing.authorEmail && (emailLower || matchedAuthor?.email)) {
      existing.authorEmail = emailLower || matchedAuthor?.email || '';
      existing.authorName = matchedAuthor?.name || params.authorName || existing.authorName;
      existing.authorCode = matchedAuthor?.code || existing.authorCode;
      existing.authorId = matchedAuthor?.id ?? existing.authorId;
      updated = true;
    }
    if (updated) {
      writePortalApprovalsStore(store);
    }
    return existing;
  }

  const { lines, docTotal } = buildPortalApprovalLines(
    meta.objType,
    params.headerData,
    params.rawLines,
    emailLower || matchedAuthor?.email
  );

  const now = new Date();
  const isoDate = now.toISOString().split('T')[0] + 'T00:00:00Z';
  const timeStr = now.toTimeString().split(' ')[0];

  const record: PortalApprovalRecord = {
    id: `PORTAL-APR-${params.draftDocEntry}`,
    code: 900000 + Number(params.draftDocEntry),
    draftDocEntry: Number(params.draftDocEntry),
    draftDocNum: params.draftDocNum || Number(params.draftDocEntry),
    draftObjectType: '112',
    draftTable: 'ODRF',
    objectType: meta.objType,
    targetTable: meta.tableName,
    docObjectCode: meta.docObjectCode,
    companyDB: params.companyDB || params.headerData?.CompanyDB || params.headerData?.companyDB,
    objectTypeLabel: meta.labelPt,
    origin: 'PORTAL',
    status: 'W',
    creationDate: isoDate,
    creationTime: timeStr,
    authorId: matchedAuthor?.id,
    authorCode: matchedAuthor?.code || 'PORTAL_USER',
    authorName: resolveRealPersonName(
      [matchedAuthor?.name, params.authorName, params.headerData?.RequesterName],
      emailLower || matchedAuthor?.email || ''
    ) || 'Usuário Portal de Compras',
    authorEmail: emailLower || matchedAuthor?.email || '',
    cardCode: params.headerData?.CardCode || '',
    cardName: (
      params.objectType === '1470000113' ||
      isServiceAccountName(params.headerData?.CardName) ||
      ['manager', 'sap', 'sa'].includes(String(params.headerData?.CardName || '').trim().toLowerCase())
    )
      ? (resolveRealPersonName(
          [matchedAuthor?.name, params.authorName, params.headerData?.RequesterName],
          emailLower || matchedAuthor?.email || ''
        ) || 'Solicitação Interna')
      : (params.headerData?.CardName || resolveRealPersonName([matchedAuthor?.name, params.authorName, params.headerData?.RequesterName], emailLower) || params.headerData?.CardCode || 'Solicitação Interna'),
    docTotal,
    bplId: params.headerData?.BPL_IDAssignedToInvoice || params.headerData?.BPLID || null,
    bplName: (params.headerData?.BPL_IDAssignedToInvoice === 3 || params.headerData?.BPLID === 3) ? 'QUALITECH MACAÉ' : 'QUALITECH MATRIZ',
    comments: params.headerData?.Comments || '',
    lines,
    convertedDocEntry: null,
    convertedDocNum: null,
    convertedAt: null,
    conversionMethod: null,
    draftPayload: {
      ...(params.draftPayload || {}),
      DocObjectCode: meta.docObjectCode,
      ObjectType: meta.objType
    }
  };

  sanitizeApprovalRecord(record);
  store.unshift(record);
  writePortalApprovalsStore(store);
  return record;
}

export function updatePortalDraftApproval(
  draftDocEntry: number,
  updatedPatch: any,
  userEmail?: string
): PortalApprovalRecord | null {
  const store = readPortalApprovalsStore();
  const idx = store.findIndex(r => r.draftDocEntry === Number(draftDocEntry));
  if (idx === -1) return null;

  const existing = store[idx];
  const meta = resolveMarketingObjectMeta(
    updatedPatch?.ObjectType || updatedPatch?.DocObjectCode || existing.objectType,
    existing.docObjectCode
  );
  const mergedPayload = {
    ...(existing.draftPayload || {}),
    ...(updatedPatch || {}),
    DocObjectCode: meta.docObjectCode,
    ObjectType: meta.objType
  };

  existing.objectType = meta.objType;
  existing.docObjectCode = meta.docObjectCode;
  existing.targetTable = meta.tableName;
  existing.objectTypeLabel = meta.labelPt;
  existing.draftObjectType = '112';
  existing.draftTable = 'ODRF';

  if (updatedPatch?.CardCode !== undefined) existing.cardCode = updatedPatch.CardCode;
  if (updatedPatch?.CardName !== undefined) existing.cardName = updatedPatch.CardName;
  if (updatedPatch?.Comments !== undefined) existing.comments = updatedPatch.Comments;

  if (Array.isArray(updatedPatch?.DocumentLines) && updatedPatch.DocumentLines.length > 0) {
    const { lines, docTotal } = buildPortalApprovalLines(
      meta.objType,
      mergedPayload,
      updatedPatch.DocumentLines,
      userEmail || existing.authorEmail
    );
    existing.lines = lines;
    existing.docTotal = docTotal;
  }

  existing.draftPayload = mergedPayload;
  writePortalApprovalsStore(store);
  return existing;
}

export function cancelPortalDraftApproval(
  draftDocEntry: number,
  reason = 'Esboço cancelado/excluído no Portal de Compras',
  actorEmail = ''
): PortalApprovalRecord | null {
  const store = readPortalApprovalsStore();
  const idx = store.findIndex(r => r.draftDocEntry === Number(draftDocEntry));
  if (idx === -1) return null;

  const record = store[idx];
  record.status = 'N';
  const nowIso = new Date().toISOString();
  record.lines.forEach(l => {
    l.requiredApprovers.forEach(a => {
      if (a.status === 'W') {
        a.status = 'N';
        a.approvedBy = actorEmail ? `Cancelado (${actorEmail})` : 'Cancelado';
        a.approvedAt = nowIso;
        a.remarks = reason;
      }
    });
  });

  writePortalApprovalsStore(store);
  return record;
}

export function acquireConversionLock(draftDocEntry: number): boolean {
  if (inFlightConversions.has(draftDocEntry)) return false;
  inFlightConversions.add(draftDocEntry);
  return true;
}

export function releaseConversionLock(draftDocEntry: number): void {
  inFlightConversions.delete(draftDocEntry);
}

/**
 * Security check: Confirms if the logged-in user's email strictly matches the stage approver's email.
 */
export function isEmailAuthorizedForStage(
  loggedEmail?: string | null,
  stageApproverEmail?: string | null
): boolean {
  const cleanUserEmail = String(loggedEmail || '').trim().toLowerCase();
  if (!cleanUserEmail) return false;
  const stageEmails = String(stageApproverEmail || '')
    .split(/[,;/]+/)
    .map(e => e.trim().toLowerCase())
    .filter(Boolean);
  return stageEmails.includes(cleanUserEmail);
}


