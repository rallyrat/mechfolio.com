export type UserRole = 'developer' | 'user';

export type User = {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  is_active: boolean;
};

export type ServiceEmailPreference = 'enabled' | 'disabled';

export type Client = {
  id: number;
  first_name: string;
  surname: string;
  address: string | null;
  email: string | null;
  phone: string | null;
  notes: string | null;
  service_email_preference: ServiceEmailPreference;
  archived_at: string | null;
  version: number;
  created_at?: string;
  updated_at?: string;
  vehicles?: Vehicle[];
};

export type OdometerUnit = 'km' | 'mi';

export type NextServiceStatus = 'none' | 'upcoming' | 'due_soon' | 'overdue';

export type JobType = 'service' | 'repair' | 'inspection' | 'other';
export type JobStatus = 'draft' | 'in_progress' | 'completed' | 'cancelled';

export type VehicleActiveJob = {
  id: number;
  status: JobStatus;
  type: JobType;
};

export type Vehicle = {
  id: number;
  client_id: number;
  plate_display: string;
  plate_normalized: string;
  make: string;
  model: string;
  body_type: string | null;
  year: number | null;
  vin: string | null;
  odometer_value: number;
  odometer_unit: OdometerUnit;
  notes: string | null;
  archived_at: string | null;
  version: number;
  client?: Client;
  service_schedule?: ServiceSchedule | null;
  /** Every open job, and only the latest past ones. */
  work_jobs?: WorkJob[];
  past_job_count?: number;
  /** The latest first. Only on the vehicle itself. */
  ownerships?: Ownership[];
  /** Present on search / recent payloads */
  active_job?: VehicleActiveJob | null;
  open_job_count?: number;
  has_draft_job?: boolean;
  next_service_status?: NextServiceStatus;
  next_service_label?: string | null;
};

export type Ownership = {
  id: number;
  client: Pick<Client, 'id' | 'first_name' | 'surname'> | null;
  started_at: string;
  ended_at: string | null;
};

export type ServiceSchedule = {
  id: number;
  vehicle_id: number;
  next_due_on: string | null;
  interval_months: number | null;
  last_service_job_id: number | null;
  override_reason: string | null;
  revision: number;
};

/** A vehicle's next service, whether or not the client can be emailed about it. */
export type ServiceDue = ServiceSchedule & {
  next_due_on: string;
  vehicle: Vehicle;
  /** What became of the email for this service. */
  latest_reminder: ReminderDelivery | null;
};

export type WorkJob = {
  id: number;
  vehicle_id: number;
  client_id: number;
  type: JobType;
  performed_on: string;
  mileage: number | null;
  mileage_unit: OdometerUnit | null;
  assigned_to: number | null;
  reported_issue: string | null;
  notes: string | null;
  status: JobStatus;
  cancel_reason: string | null;
  resets_service_schedule: boolean;
  completed_at: string | null;
  version: number;
  vehicle?: Vehicle;
  client?: Client;
  checklist_items?: JobChecklistItem[];
  parts?: JobPart[];
  /** In lists: the issue and the parts, or the start of the notes, in one line. */
  summary?: string | null;
  /** Why tasks were left open when the job was completed. Only on the job itself. */
  checklist_acknowledgement?: { reason: string; by: string | null; at: string } | null;
};

export type ChecklistItemStatus = 'pending' | 'completed' | 'not_applicable';

export type JobChecklistItem = {
  id: number;
  work_job_id: number;
  label: string;
  status: ChecklistItemStatus;
  notes: string | null;
  completed_by: number | null;
  completed_at: string | null;
  position: number;
  is_custom: boolean;
};

export type JobPart = {
  id: number;
  work_job_id: number;
  description: string;
  quantity: number;
};

export type ReminderDeliveryStatus =
  | 'pending'
  | 'claimed'
  | 'accepted'
  | 'failed'
  | 'needs_attention'
  | 'cancelled';

/** The tabs on the Reminders page. */
export type ReminderBucket = 'upcoming' | 'overdue' | 'needs_attention' | 'closed';

export type ReminderDelivery = {
  id: number;
  service_schedule_id: number;
  vehicle_id: number;
  client_id: number;
  recipient_email: string | null;
  due_on: string;
  scheduled_send_on: string;
  status: ReminderDeliveryStatus;
  claimed_at: string | null;
  sent_at: string | null;
  failure_reason: string | null;
  /** Set while a failed email will still be tried again on its own. */
  next_attempt_at: string | null;
  /** Whether the server sends reminders at all. The same for every row; added when the list is read. */
  sending_enabled: boolean;
  vehicle?: Vehicle;
  client?: Client;
};

export type AttachmentCategory =
  | 'logbook'
  | 'licence'
  | 'vehicle_photo'
  | 'work_photo'
  | 'other';

export type Attachment = {
  id: number;
  attachable_type: string;
  attachable_id: number;
  category: AttachmentCategory;
  original_name: string;
  mime: string;
  size: number;
  caption: string | null;
  created_at: string;
};

/** A file on one of a vehicle’s jobs. */
export type JobFile = Attachment & { job: Pick<WorkJob, 'id' | 'type' | 'performed_on'> | null };

export type GarageSettings = {
  id: number;
  garage_name: string;
  address: string | null;
  phone: string | null;
  email: string | null;
  reminder_copy_enabled: boolean;
  reminder_copy_email: string | null;
  default_service_interval_months: number;
  reminder_lead_days: number;
  odometer_unit: OdometerUnit;
  vin_override_enabled: boolean;
  /** Set in the server's configuration, so it is shown but cannot be changed here. */
  reminders_send_enabled: boolean;
  version: number;
};

export type ChecklistTemplateItem = {
  id: number;
  checklist_template_id: number;
  label: string;
  position: number;
  is_required: boolean;
};

export type ChecklistTemplate = {
  id: number;
  name: string;
  is_active: boolean;
  version: number;
  items?: ChecklistTemplateItem[];
};

export type Invitation = {
  id: number;
  email: string;
  name: string;
  expires_at: string;
  /** Empty when the email didn’t go out. */
  sent_at: string | null;
  accepted_at: string | null;
  revoked_at: string | null;
  created_at: string;
};

export type SearchResult = {
  clients: Client[];
  vehicles: Vehicle[];
  recent_vehicles: Vehicle[];
  /** There are more matches than the ones listed. */
  clients_has_more?: boolean;
  vehicles_has_more?: boolean;
  looks_like_plate?: boolean;
  suggested_plate?: string;
};

export type Paginated<T> = {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
};

export type ApiEnvelope<T> = {
  data: T;
  meta?: Record<string, unknown>;
};

export type ApiErrorBody = {
  message: string;
  errors?: Record<string, string[]>;
  code?: string;
  matches?: unknown[];
};
