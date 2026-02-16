// types/quota.ts
export interface Quota {
  enqueteId: number;
  variableQuota: string;
  libelleReponse: string;
  objectifMinimum: number;
  objectifMaximum: number;
  completes: number;
  restant: number;
  autoriserDepassement: boolean;
}

export interface GroupedQuotas {
  [key: string]: Quota[];
}

export interface QuotaStatus {
  percentage: number;
  color: string;
  status: string;
  isCompleted: boolean;
}
