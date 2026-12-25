export class CreateLocationDto {
  company_id: string;
  code: string;
  name: string;
  location_type?: string;
  country?: string;
  city?: string;
  state?: string;
  district?: string;
  street_address?: string;
  postal_code?: string;
  latitude?: number;
  longitude?: number;
  timezone?: string;
  email?: string;
  phone?: string;
  contact_person_id?: string;
  location_manager_id?: string;
  cost_center_id?: string;
  effective_start_date: string;
  effective_end_date?: string;
}
