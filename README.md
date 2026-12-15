# Corporate Policy Dashboard

A one-page overview of corporate policy for the Emtek Group HR team. It shows three things side by side:

- **A. Policy Development.** Policies and SOPs being drafted, the stage each one is at, and how long they take to close.
- **B. External Regulation (HR only).** Indonesian laws and regulator rules (UU, PP, POJK, PBI, PMK), what each one requires, and how far the company has gone in meeting it.
- **C. Internal Regulation.** The company's existing policies, SOPs, work instructions, guidelines and decrees (SK).

There are also progress cards for the three policy pillars (Governance & Strategy, Digitalization, Awareness Program) and a Reports section with CSV downloads.

It is plain HTML, CSS and JavaScript. There is nothing to install and no build step.

> **Sample data.** The rows under Policy Development and Internal Regulation are made up for the demo. The five external regulations are real, but the requirement, concern and fulfilment text next to them is illustrative. Replace both before anyone relies on the page. See [Editing the data](#editing-the-data).

---

## Opening it

**Quickest way:** double-click `index.html`. It opens in your browser and works offline. Without internet the page falls back to system fonts, but everything still works.

**Through a local web server** (closer to how it runs once it is hosted). From this folder, in PowerShell:

```powershell
python -m http.server 5520 --bind 127.0.0.1
```

Then open <http://localhost:5520>. Press Ctrl+C in that window to stop the server.

---

## What every control does

| Control | Where | What it does |
|---|---|---|
| **Overview** | Sidebar | Scrolls back to the top. |
| **Policy Register** | Sidebar | Scrolls to section C, the internal regulation register. |
| **Policy Request** | Sidebar, page header, under the policy table | Opens the *New policy request* form (see below). |
| **Governance & Strategy / Digitalization / Awareness Program** | Sidebar | Scrolls to that pillar's card and outlines it for a moment. The lock icon means the Governance pillar includes HR-only content. |
| **Reports & Analytics**, **Export** | Sidebar, page header | Scrolls to the Reports section. |
| **Search** (or **Ctrl K**, **⌘K** on Mac) | Top bar | Searches pages, policies, regulations and internal documents. Use the arrow keys and Enter, or click. Picking a result scrolls to its row and highlights it. Esc closes the search. |
| **Bell** | Top bar | Shows what needs attention: policies waiting for final approval, the latest approved document, and regulations still in progress. Click an item to jump to its row. |
| **Function** filter and title search | Section A table | Narrows the list of policies in development. |
| **Awaiting final approval** list | Section A, Lifecycle card | Click a policy to jump to its row. |
| **All / OJK / BI / Kementerian / Other** chips | Section B | Filters the regulations by issuing institution. |
| **Department** filter and title/ID search | Section C register | Narrows the register. |
| **Published by type** chart and its legend | Section C | Click a type (SOP, WI, …) to filter the register to it. Click it again, or the chip that appears above the table, to clear the filter. |
| **CSV downloads** | Reports | Downloads policy development, external regulations or internal regulations as a CSV file that opens correctly in Excel, including Indonesian text. |
| **Print dashboard** | Reports | Prints the page, or saves it as a PDF, in A4 landscape. Buttons and menus are left out of the printout. |
| **View as HR / Employee** | Bottom of the sidebar | Shows the page the way each audience would see it. In the Employee view, section B is replaced by a notice that it is visible to HR only. |
| **Reset demo data** | Page footer | Removes any requests you added and switches back to the HR view. |

### The New policy request form

The form needs a title. Type, function, person in charge (PIC), pillar and reason are optional or have defaults. When you submit, the new policy:

- appears at the top of the section A table at the *Drafted* stage,
- is added to the Drafted count and the document total,
- is remembered by **this browser only** (it is saved in the browser's local storage).

Requests are not sent anywhere or shared with other people. The form shows how the flow would work. Connecting it to a real system (e-form, email, a database) is a separate piece of work.

---

## "HR only" is a preview, not a lock

The **View as** switch only changes what the page displays. It does **not** protect anything. The external regulation data still sits in `assets/js/data.js`, and anyone who can open the page can read that file.

To make section B truly HR-only, choose one of these:

- host the dashboard on an internal server that only the HR team can sign in to, or
- publish two copies: an HR copy with the regulations, and an employee copy whose `data.js` has an empty `regulations: []` list, each behind the right sign-in.

Do not put it on a public host such as GitHub Pages with real company data.

---

## Editing the data

Everything on the page comes from one file: [`assets/js/data.js`](assets/js/data.js). Open it in any text editor (Notepad works; VS Code is easier), change the values, save, and refresh the page.

Rules that keep the page working:

- Dates are written `YYYY-MM-DD`, for example `"2026-12-09"`.
- Text goes inside double quotes. A comma goes after every item except the last one in a list.
- If the page goes blank after an edit, there is almost always a missing comma, quote or bracket near your change. Press F12 and look at the Console tab, which names the line.

### What each part controls

| Field | Shown in |
|---|---|
| `meta.asOf` | "Data as of …" under the page title. It is also the year used for new request IDs. |
| `meta.period` | The small label above the title (for example "Q4 2026"). |
| `stages` | The five lifecycle stage names, in order. Keep five. The table and the request form rely on this order. |
| `stageCounts` | Documents per stage this year, in the same order as `stages`. These numbers drive the lifecycle bar, the stage tiles and the first two KPI tiles. |
| `timeToClose` | The time-to-close chart. The last two months give the "−2 days vs Nov" comparison. The chart axis grows to fit large values. |
| `policies` | Rows in the section A table. `stage` is a number from 0 (Drafted) to 4 (Publication). Rows at stage 3 that are not Declined appear in the *Awaiting final approval* list. |
| `regulations` | Section B. `group` must be one of `OJK`, `BI`, `Kementerian` or `Other`, because it drives the filter chips. `status` should be `Fulfilled`, `In progress` or `Monitoring`, because it drives the fulfilment bar. |
| `internal` | Rows in the section C register. |
| `publishedByType` | The *Published by type* chart. The counts add up to the "Internal regulations" KPI. |
| `publishedThisQuarter` | The "+N this quarter" text on that KPI. |
| `pillars` | The three pillar cards. `progress` is a percentage (0–100). `icon` must be `landmark`, `monitor` or `megaphone`, unless you add a new icon to `index.html`. |

### Keep the totals consistent

`stageCounts` is a yearly total. The tables list only the latest rows. The page does not cross-check them, so when you add or move a policy, update `stageCounts` too. For example, *Pending approval* (the Final Approval count) should match the number of policies in the *Awaiting final approval* list.

### Status colours

| Colour | Status values |
|---|---|
| Green | `Approved`, `Fulfilled` |
| Amber | `Pending`, `In progress`, `Under review` |
| Red | `Declined` |
| Grey | `Monitoring`, `Draft`, and any other value |

Each status also shows as a word, so it never relies on colour alone.

### Adding a new function or department

The Function and Department dropdowns list HR, Finance, GA and IT. To add one (for example Legal), add an `<option>Legal</option>` to the right dropdown in `index.html`:

- the section A filter is `id="dev-fn"`,
- the section C filter is `id="int-dept"`,
- the request form is `id="req-fn"`.

---

## Putting it online

The dashboard is a folder of static files, so any internal web server can host it (IIS, Nginx, Apache, or your company's intranet hosting). Copy the whole `corporate-policy-dashboard` folder and keep its structure:

```
corporate-policy-dashboard/
├── index.html              the page
├── README.md               this file
└── assets/
    ├── css/styles.css      all styling, light theme, print layout
    ├── js/data.js          ← the only file HR needs to edit
    ├── js/app.js           behaviour: charts, filters, search, form, exports
    └── img/favicon.svg     browser tab icon
```

Read [the HR-only section](#hr-only-is-a-preview-not-a-lock) before choosing where to host it.

---

## Good to know

- **Browsers.** Current versions of Edge, Chrome, Firefox and Safari.
- **Phones and tablets.** The layout adapts down to phone width. The sidebar becomes a menu behind the ☰ button, and wide tables scroll sideways inside their card.
- **Accessibility.** Every control works with the keyboard. There is a "Skip to content" link and every field has a label. Charts have text descriptions for screen readers. Status labels pair colour with text.
- **Motion.** Cards fade in as you scroll, numbers count up and charts draw in. If the computer is set to reduce motion, the page shows everything in its final state straight away.
- **Fonts.** Inter and Plus Jakarta Sans come from Google Fonts. Without internet the page uses system fonts instead.
- **Regulation sources.** Regulation numbers, titles and effective dates were taken from the official JDIH and BPK regulation databases. Check them there again before you publish updates.
