# Limitation probe log

Date: 2026-10-11T16:38:07Z

## Auth & roles
- Public signup POST /api/auth/register → HTTP 404 (expect 404)
- Bad login → HTTP 422 msg=These credentials do not match our records.
- Developer token len=50, user token len=50
- Regular user invite → HTTP 403 msg=Developer access required.
- Regular user patch garage settings → HTTP 403 msg=This action is unauthorized.
- Regular user list users → HTTP 403 msg=This action is unauthorized.
- Regular user deactivate → HTTP 403 msg=This action is unauthorized.
- User PATCH account with role=developer → HTTP 200 body={"data":{"updated":true}}
- User role after escalation attempt: user (expect user)

## Invitations
- Fresh invite token len=64
- Accept once → HTTP 201
- Accept reuse same token → HTTP 422 msg=Invitation is invalid or expired.
- Invalid invite token show → HTTP 404 msg=Invitation is invalid or expired.

## Deactivation
- Deactivated user GET /account with old token → HTTP 401 msg=Unauthenticated.
- Deactivated user login → HTTP 403 msg=Account is deactivated.

## Clients & vehicles
- Client missing surname/contact → HTTP 422 msg=The surname field is required. errors={"surname":["The surname field is required."]}
- Client with no email/phone → HTTP 201 msg={"data":{"first_name":"No","surname":"Contact","updated_at":"2026-10-11T16:38:39.000000Z","created_at":"2026-10-11T16:38:39.000000Z","id":7}}
- Client created id=8
- Vehicle empty plate → HTTP 422 msg=The plate field is required.
- Vehicle create → HTTP 201
- Duplicate normalized plate → HTTP 500 msg=SQLSTATE[23505]: Unique violation: 7 ERROR:  duplicate key value violates unique constraint "vehicles_plate_active_unique"
DETAIL:  Key (plate_normalized)=(DUP001) already exists. (Connection: pgsql, Host: 127.0.0.1, Port: 5433, Database: mechfolio, SQL: insert into "vehicles" ("client_id", "plate_display", "plate_normalized", "make", "model", "body_type", "year", "vin", "odometer_value", "odometer_unit", "notes", "updated_at", "created_at") values (8, DUP-001, DUP001, Ford, Focus, ?, ?, ?, 0, km, ?, 2026-10-11 16:38:39, 2026-10-11 16:38:39) returning "id")
- Invalid VIN without override → HTTP 422 msg=VIN is invalid.
- Vehicle id=8 version=1
- Search 'lm-55' vehicles=1 looks_like_plate=true
- Search empty q → HTTP via curl keys=clients,vehicles,recent_vehicles
- Vehicle update version=1 → HTTP 200
- Stale version conflict → HTTP 409 code=version_conflict msg=Record was updated by someone else.
- Ownership transfer API → HTTP 422 msg=The version field is required. {"message":"The version field is required.","errors":{"version":["The version field is required."]}}

## Jobs / mileage / completion
- New job id=4 checklist_items=11
- Complete with pending checklist → HTTP 422 msg=11 checklist item(s) are still pending. Resolve them or acknowledge with a reason.
- Complete acknowledge without reason → HTTP 422 msg=Provide a reason when acknowledging unresolved checklist items.
- Complete with acknowledge reason → HTTP 200 status=completed
- Complete repair with decreasing mileage → HTTP 422 msg=Mileage is lower than the current reading. Provide a correction reason to continue.
- Complete with mileage_correction_reason → HTTP 200 msg={"data":{"id":5,"vehicle_id":8,"client_id":8,"type":"repair","performed_on":"2026-10-11T00:00:00.000000Z","mileage":1000,"mileage_unit":null,"assigned_to":null,"reported_issue":"low miles","notes":nul status=completed
- Backdated job higher mileage complete → HTTP 422 msg=Backdated job cannot record higher mileage than a newer job.
- Edit completed job as user → HTTP 422 msg=Completed jobs cannot be edited directly.
- Amend as regular user → HTTP 403 msg=This action is unauthorized.
- Amend as developer → HTTP 401 msg=Unauthenticated.
- Add part → HTTP 201
- Add custom checklist → HTTP 201

## Attachments
- Valid PDF upload → HTTP 000 id=
Warning: file_get_contents(/var/folders/4l/h4335ph93pg7t2dt80148xfc0000gn/T/tmp.k31GFtQvt6/body.json): Failed to open stream: No such file or directory in Command line code on line 1
- EXE upload → HTTP 000 msg=
Warning: file_get_contents(/var/folders/4l/h4335ph93pg7t2dt80148xfc0000gn/T/tmp.k31GFtQvt6/body.json): Failed to open stream: No such file or directory in Command line code on line 1
null
- Fake JPEG (wrong content) → HTTP 000 msg=
Warning: file_get_contents(/var/folders/4l/h4335ph93pg7t2dt80148xfc0000gn/T/tmp.k31GFtQvt6/body.json): Failed to open stream: No such file or directory in Command line code on line 1
null
- >15MB PDF → HTTP 000 msg=
Warning: file_get_contents(/var/folders/4l/h4335ph93pg7t2dt80148xfc0000gn/T/tmp.k31GFtQvt6/body.json): Failed to open stream: No such file or directory in Command line code on line 1
null
- Download without auth → HTTP 000 msg=
Warning: file_get_contents(/var/folders/4l/h4335ph93pg7t2dt80148xfc0000gn/T/tmp.k31GFtQvt6/body.json): Failed to open stream: No such file or directory in Command line code on line 1
null
- Download with auth → HTTP 000
- List vehicle attachments → HTTP 000 count=
Warning: file_get_contents(/var/folders/4l/h4335ph93pg7t2dt80148xfc0000gn/T/tmp.k31GFtQvt6/body.json): Failed to open stream: No such file or directory in Command line code on line 1
0

## Reminders
- List reminders → HTTP 000
- Config: REMINDERS_SEND_ENABLED=false
- dispatch-reminders output: Claimed 0 reminder(s).
- No reminder id available for preview

## Developer amend (retry)
- Amend completed job # as developer → HTTP 000 msg=
Warning: file_get_contents(/var/folders/4l/h4335ph93pg7t2dt80148xfc0000gn/T/tmp.k31GFtQvt6/body.json): Failed to open stream: No such file or directory in Command line code on line 1
null

## Contact requirement gap check
client_no_contact id=7 email=null phone=null

## Active job indicator / search payload richness
no vehicle

## Jobs list filters
- Filter in_progress → HTTP 000 count=
Warning: file_get_contents(/var/folders/4l/h4335ph93pg7t2dt80148xfc0000gn/T/tmp.k31GFtQvt6/body.json): Failed to open stream: No such file or directory in Command line code on line 1
0
- Jobs search q=LM → HTTP 000 count=
Warning: file_get_contents(/var/folders/4l/h4335ph93pg7t2dt80148xfc0000gn/T/tmp.k31GFtQvt6/body.json): Failed to open stream: No such file or directory in Command line code on line 1
0

## Attachments (retry)
- Valid PDF → HTTP 201 
  att_id=2
- EXE rejected → HTTP 422 msg=File type is not allowed.
- Fake JPEG content → HTTP 422 msg=File type is not allowed.
- >15MB PDF → HTTP 413 
- Download no auth → HTTP 401 msg=Unauthenticated.
- Download auth → HTTP 200 
- List attachments → HTTP 200 

## Reminders / search / amend (retry)
- List reminders → HTTP 200 
  reminder_count=1
- Reminder preview → HTTP 200 
- Search LM → HTTP 200 
  keys=id,client_id,plate_display,plate_normalized,make,model,body_type,year,vin,odometer_value,odometer_unit,notes,archived_at,version,created_at,updated_at,client,service_schedule
  service_schedule=yes
  active_job_field=no
  completed_job=3
- Developer amend → HTTP 200 
- Jobs filter in_progress → HTTP 200 
- Jobs search q=LM → HTTP 200 
- Transfer with version → HTTP 200 
- HEIC upload → HTTP 422 msg=File type is not allowed.

## Attachments / reminders / UI (verified)

- Valid PDF → 201; EXE/fake JPEG/HEIC → 422; >15MB → 413; download 401/200
- REMINDERS_SEND_ENABLED=false → dispatch claims → needs_attention ("Automatic sending disabled.")
- Search vehicle keys include client + service_schedule; no active_job field
- Developer amend → 200; transfer with version → 200
- Web: login → Search; desktop sidebar; mobile bottom tabs; reminders upcoming row; More developer menus
- Client without contact persists (gap); duplicate plate → 500 (gap)

