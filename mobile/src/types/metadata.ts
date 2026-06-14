export interface Department {
  id: string;
  name: string;
  code: string;
}

export interface ClassEntity {
  id: string;
  department_id: string;
  semester: number;
  division: string;
  academic_year: string;
}

export interface DepartmentListResponse {
  success: boolean;
  message: string;
  data: Department[];
}

export interface ClassListResponse {
  success: boolean;
  message: string;
  data: ClassEntity[];
}
