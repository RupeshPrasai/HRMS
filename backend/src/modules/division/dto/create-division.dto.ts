export class CreateDivisionDto {
  company_id: string;
  code: string;
  name: string;
  description?: string;
  business_unit_id?: string;
  head_id?: string;
  cost_center_id?: string;
  effective_start_date: string;
  effective_end_date?: string;
}
