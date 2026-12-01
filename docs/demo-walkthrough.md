# Demo walkthrough: one patient from the ER to payment

This script takes one patient from a chatbot question, through the ER, a lab test, admission and
discharge, to billing, payment and the administrator's review. It uses the seven demo accounts and
seven AI agents in the admin portal. It takes about 15 minutes.

Everything here is **sample data**. The patient, the doctor and all amounts are made up. PhilHealth
case-rate amounts in the claims prep agent are samples, not official rates. Lab reference ranges are
typical adult values used for the demo.

## Before you start

- Run the site (`npm run dev`) and open `http://localhost:3000/admin/login`.
- Optional: **Demo tools › Reset demo data** (as Administrator) for a clean start.
- No API key is needed. Without `ANTHROPIC_API_KEY` every agent runs on its built-in rules, and the
  screens show a "Built-in rules" tag. With a key they show "Claude", and the registration helper can
  also read an ID **photo**.
- To switch accounts, use **Sign out** (top right) and pick another quick sign-in button. Every
  account uses the shared demo password (`DEMO_PASSWORD`, default `mmcc-demo-2026`).

| Account (quick sign-in) | Email | Role |
|---|---|---|
| Admitting and ER desk | admitting@mmcc.demo | Registers patients, ER arrivals, assigns beds, completes discharges |
| Nurse station | nurse@mmcc.demo | Vital signs, nursing notes, medicines given, supply charges |
| Doctor | doctor@mmcc.demo | Assessment, lab orders, admit and discharge orders, signs the discharge packet |
| Medical technologist | medtech@mmcc.demo | Lab queue: receive specimen, enter and release results |
| Billing and HMO | billing@mmcc.demo | Charge check, PhilHealth and HMO, final statement |
| Cashier | cashier@mmcc.demo | Payment, receipt, shift close-out |
| Hospital administrator | admin@mmcc.demo | Management view: dashboard, census, reports, ops summary, feedback, users, log |

## The story

### 1. The patient asks the chatbot (public site, no sign-in)
1. Open `http://localhost:3000/` and click the **Ask MMCC** chat bubble.
2. Type: *Mataas ang lagnat ko ng 3 araw at nagsusuka ako. Bukas ba ang ER ngayon?*
3. **Front desk chatbot** answers in Filipino that the ER is open 24 hours and shows the ER call button.

### 2. Admitting registers the patient and signs them into the ER
Account: **Admitting and ER desk**
1. **Patients › Register patient**.
2. Click **Fill from an ID** to open the **Registration helper**.
   - Click **Sample ID, new patient**, then **Read ID and check records**. The form fills in
     (name, birth date, sex, address) and the helper reports "No existing record matches".
   - To show the duplicate warning, click **Sample ID, returning patient** instead. It matches a
     sample patient with the same birth date and a near-identical name.
   - With an API key you can use **Take or choose photo** instead. The photo is read and not saved.
3. Add a mobile number if you like, then **Register patient**.
4. Click **Log ER arrival**. Chief complaint: *Fever for 3 days with vomiting*. Triage **3 · Urgent**.
   Click **Log ER arrival**. The ER fee is charged automatically.

### 3. The nurse takes vital signs; the doctor assesses and orders a CBC
Account: **Nurse station**
1. **Emergency room**, then **Open account** on the patient. The visit opens on the **Chart** tab.
2. Record vital signs (for example BP 100/60, HR 112, RR 22, Temp 38.9, SpO₂ 97, pain 4), then
   click **Record vital signs**. Values outside common ranges show in red.
3. Add a nursing note.
4. Under **Medicines given**, choose *Paracetamol 1 g IV*, dose *1 g*, route *IV*, then click
   **Record and charge**. The medicine goes on the chart and the bill in one step.

Account: **Doctor**
1. **My patients** shows everyone in the ER and on the wards. Click **Open chart** on the patient.
2. On **Chart**, write a **Doctor's assessment**.
3. **Orders and labs** › **Order a lab test**. *Complete blood count* is preselected. Choose
   **STAT**, then **Order test**.

### 4. The medtech releases the result; the doctor admits; admitting assigns a bed
Account: **Medical technologist**
1. **Laboratory** shows the STAT CBC.
2. Click **Specimen received**. The CBC is charged now.
3. Click **Enter results** and type the values (for example Hgb 138, Hct 47, RBC 4.9, WBC 3.2,
   Neutrophils 45, Lymphocytes 48, Monocytes 5, Eosinophils 2, Basophils 0, Platelets 92).
   Values outside the range turn red with High/Low.
4. Click **Release to the doctor**.

Account: **Doctor**
1. Open the chart again. **Orders and labs** shows the released CBC with its flags.
2. Fill in **Admit order**: diagnosis *Dengue fever with warning signs*, attending doctor (preset
   to the doctor's own record), room type *Semi-private*. Click **Write admit order**.

Account: **Admitting and ER desk**
1. **Admissions**. The order appears under **Admit orders waiting for a bed**.
2. Click **Assign bed**, pick a free bed (for example 306-B), then **Admit patient**. The doctor and
   diagnosis come from the order.

### 5. Ward care and charges; the doctor discharges with the discharge packet
Account: **Nurse station**
1. Open the patient (from **Admissions** or **Bed board**). Record another set of vital signs, give
   *Paracetamol 500 mg tablet* (route PO), and add a note.
2. To give the charge checker something to find, open **Charges** and post *IV set* **twice**.

Account: **Doctor**
1. Open the chart, then the **Discharge packet** tab.
2. **Discharge order**: condition *Improved*, final diagnosis, optional note. Click
   **Write discharge order**.
3. **Discharge packet agent**: choose **Filipino** (or English), then click **Draft from the chart**.
   It drafts the summary from the chart, take-home medicines (oral medicines already given),
   instructions, warning signs for the diagnosis, and a follow-up date on the attending doctor's
   next clinic day at least a week away.
4. Edit anything. For example, set the paracetamol to *1 tableta tuwing 6 oras kung may lagnat*,
   *3 araw*. Then click **Sign discharge packet**. Until it is signed it stays a draft, and the
   nurse and admitting see it as a draft. **Print** gives a paper copy.

### 6. Billing: charge checker, claims prep, statement
Account: **Billing and HMO**
1. **Billing and HMO**, open the patient's account, then the **Checks** tab.
2. **Charge capture checker** › **Run check**. It flags the doubled IV set and the missing
   professional fee for the attending doctor.
   - Click **Remove this charge** on the doubled IV set.
   - Post the attending fee from **Charges** (*Attending physician's daily visit*, with the doctor),
     then **Check again**. Result: "The bill matches the chart."
3. **PhilHealth and HMO claims prep**: enter a sample PIN (for example `12-000000001-2`), leave
   "The member", then click **Prepare claim**. It fills the claim fields, suggests the ICD-10 code
   (A90, to be confirmed by the coder) and lists the documents still needed. It also proposes a
   **sample** deduction, capped at the hospital charges. For a patient with an HMO it also drafts the
   LOA request letter.
4. Check the amount, then click **Apply to the bill**. The balance card shows
   "Covered by HMO / PhilHealth".
5. **Statement** tab, then **Print statement** for the final statement of account.

### 7. The cashier takes payment and closes the shift
Account: **Cashier**
1. **Cashier**. Find the patient under accounts with a balance, open the row and click
   **Record payment** (cash, full balance). The receipt number appears, and the receipt can be
   printed from the visit's **Payments** tab.
2. Scroll to **Close my shift**. Enter the cash counted (for example the exact amount, or ₱100 less
   to show a shortage), then click **Reconcile and close shift**. The **close-out reconciler** matches
   receipts with the count, lists cancelled or skipped receipt numbers and explains any difference.

Account: **Admitting and ER desk** (the bed is released once the bill is cleared)
1. **Admissions**. Under **Discharge orders** the patient shows "Bill cleared".
2. Click **Complete discharge**, then confirm. The bed goes to cleaning and the visit is closed.

### 8. The administrator reviews; the patient's feedback is triaged
Patient (public site): open `http://localhost:3000/feedback` and send a concern, for example
*Mababait ang mga nurse pero natagalan kami sa cashier bago makauwi.*

Account: **Hospital administrator**
1. **Dashboard** shows the census, bed occupancy and the **Operations agent** summary, with flags
   such as beds stuck in cleaning. Administrators no longer see patient charts or bills.
2. **Feedback inbox**: open the message. The **Feedback agent** has already sorted it (topic,
   urgency) and drafted a reply for staff to edit and approve. **Ask again** reruns it.
3. **Reports**: patients, lab turnaround, PhilHealth deductions, collections and today's shift closes.
4. **Agents**: all nine agents and their run history. Drafts move from "Waiting for staff" to
   "Approved by staff" when the doctor signs or billing applies the deduction.
5. **Users and roles**: add a staff account, change a role or reset a password. One-time
   passwords are shown once.

## The seven agents and where they run

| Agent | Account | Where |
|---|---|---|
| Front desk chatbot | Public | Chat bubble on every public page |
| Registration helper | Admitting | Patients › Register patient › Fill from an ID |
| Discharge packet | Doctor (nurse and admitting can read it) | Visit › Discharge packet |
| Charge capture checker | Billing | Visit › Checks |
| PhilHealth and HMO claims prep | Billing | Visit › Checks |
| Cashier close-out reconciler | Cashier | Cashier › Close my shift |
| Operations summary and feedback triage | Administrator | Dashboard, Feedback inbox, Agents |

Every agent drafts or checks; a person decides. Each run is written to **Agents › Run history** and
to the activity log.
