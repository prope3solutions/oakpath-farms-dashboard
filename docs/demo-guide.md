# Demo guide: manager and staff

How to show the app to a farm manager and to farm staff, using the **local demo farm**. Everything here runs on your laptop. The demo data never goes to the shared Supabase project.

## Before the demo (5 minutes)

1. Start Docker Desktop.
2. In the project folder:
   ```bash
   npm run db:start   # if the local database is not running yet
   npm run db:reset   # fresh demo farm, every time
   npm run dev
   ```
3. Open http://localhost:3000 on the laptop.
4. To use a phone, connect it to the same Wi-Fi as the laptop and open the **Network** address that `npm run dev` prints, for example `http://172.20.10.4:3000`.

Reset again after each demo (`npm run db:reset`) so the next one starts clean. The demo has one farm, "Demo Farm", filled with the mockup's sample data and a year of sales history.

## Logins

Every demo login uses the password **farm-demo-1**.

| Who | Email | Lands on |
| --- | --- | --- |
| Manager (Amaka) | `manager@demo.local` | Overview |
| Staff (Musa) | `staff@demo.local` | Worker home, with 3 tasks for today |
| Owner | `owner@demo.local` | Overview. Can also invite staff, change roles and edit farm settings |
| Platform admin (you) | `admin@demo.local` | Farm requests (`/admin`) |

The seed also has the mockup's people: Emeka (manager), and Grace, Tunde, Blessing, Ibrahim and Chioma (staff). Their emails are their first name followed by `@demo.local`.

## Staff demo (on a phone, about 5 minutes)

Sign in as `staff@demo.local`.

1. **Home.** Five big buttons, plus "You recorded today" at the bottom. Point out that there's nothing else to learn.
2. **Take stock out.** Tap *Broiler feed*. Each card shows how much is in stock and flags items running low. Type `2`, add a note if you like, tap *Save stock out*. The big green **Saved** panel shows the new stock level.
3. **Add stock in.** Tap *Diesel*, type `100`, save. Stock goes up.
4. **Record sale.** Tap *Eggs*. The price fills in by itself. Type `10`. The total shows ₦48,000. Choose *Will pay later*, add a customer name, save.
5. **Record expense.** Tap *Transport*, type "Okada to market", amount `1,500` (commas are fine), save.
6. **Log task done.** Musa's three tasks for today are listed. Tap *Done* on "Feed the goats". Then use "Did something not on the list?" to log extra work.
7. Back on **Home**, everything Musa recorded today is listed with times.

Points to make:
- A slow connection is fine. Tapping Save twice never saves twice.
- Staff only see their own entries. They never see the farm's money totals.

## Manager demo (laptop, about 10 minutes)

Sign in as `manager@demo.local`. If you did the staff demo first, the manager sees what Musa just entered.

1. **Overview.** Revenue, expenses, profit and unpaid tiles. Switch between 7 days, 30 days, 90 days and 12 months. Show the alerts list (low stock, fields needing attention, overdue payments) and the badges in the sidebar.
2. **Inventory.** Open *Layer mash* to show its full history (who, when, why). Do a **stock count**: type `40`, and the difference is saved as a correction. Tap **Undo** on a wrong entry. The history keeps it, crossed out.
3. **Sales and orders.** Use the *Overdue* filter, then **Mark paid** on Pelican Foods. The overdue badge in the sidebar drops. Search for "catfish".
4. **Expenses.** Spending by category. Tap *Labour* to filter the list. Switch to 12 months.
5. **Crops and fields.** Field cards with days to harvest. Filter *Needs attention*, open **B1**, log work ("Fungicide sprayed"), change the stage to *Growing*. The alert disappears from the overview.
6. **Livestock.** Open *Broiler batch 7* and change the count to 1185. The count history shows 1200 → 1185.
7. **Team and tasks.** Add a task for Musa ("Check pond 2 pump", today 15:30, high). On the phone as Musa, it appears under *Log task done*. When he taps Done, the manager sees it done.

Points to make:
- Nothing can be secretly changed. Stock is always the sum of its history, every undo or edit is logged, and nothing is ever deleted for good.
- Managers see everything in the farm. Only the owner can invite people, change roles or change the farm's name, logo and colours.

## Owner-only extras

Sign in as `owner@demo.local`:
- **Team and tasks:** invite someone (you get a link to send on WhatsApp), change a role, remove someone.
- **Farm settings:** change the name, logo and colours. Try the logo address `/brand/logo-mark.png`. The whole app re-colours for everyone.

## New farmer demo (about 3 minutes)

Shows how a new farm gets onto the platform.

1. Signed out, open http://localhost:3000. Walk through the landing page, then tap **Book a demo**.
2. Fill in the form. Pick a few farm types and upload a logo (try `assets/logo-full.jpg`). A "From your logo" colour pair appears and is selected, and the preview shows the farm name in those colours. Send it.
3. In another browser (or after signing out), sign in as `admin@demo.local`. The request is at the top of **Farm requests**, next to two sample requests.
4. Adjust the colours if you like, then tap **Approve and create farm**. The owner link is emailed to the farmer. You can also copy it or send it on WhatsApp.
5. Open http://127.0.0.1:55324 (Mailpit) to see the emails that were sent. Open the link from "Your farm ... is ready" in a signed-out browser. It says "Your farm is ready". Choose a name and password. The farmer lands on their own empty farm, with their logo and colours.

**Forgot password:** on the sign-in page tap *Forgot password?*, enter `staff@demo.local`, then open the email in Mailpit.

## Newer features (about 8 minutes)

**Staff, on a phone (`grace@demo.local`).**
1. **Home** shows a red "vaccines or medicine due" banner, and two new buttons: *Record animals* and *Vaccines*.
2. **Take stock out:** tick *Layer mash* and *Egg trays*, a number for each, one Save.
3. **Record sale:** tick two products (eggs and catfish), a quantity and price for each, one total.
4. **Record animals:** pick *Layer house 1*. Enter eggs collected and broken, deaths (the new head count shows) and feed given (it leaves stock). Tap *Take or add a photo* to attach a photo.
5. **Vaccines:** Broiler batch 7 has two overdue doses. Tap *Given* on one, pick *Poultry vaccines* and a quantity, save. It disappears from the list.

**Owner or manager, on a laptop.**
1. **Expenses** and **Sales:** *Add expense* and *New order* open as a card over the page.
2. **Livestock:** the eggs-per-day chart, lay rate and deaths per group. Open *Layer house 1* to see Grace's records (with photos) and *Undo*.
3. **Livestock > Vaccination program:** the vet chart (26 steps), what is overdue, who gave what. Choose a program and hatch date for another batch.
4. **Team and tasks > Staff activity:** what each person recorded, by day. Open *Grace* for her timeline.
5. **Salaries:** this month's payroll, with some late and some due soon. Tap *Paid* on someone (cash or transfer). The menu badge drops and *Expenses* shows "Salary: ...". *Undo* reverses both. The year table shows who was paid each month.
6. **Reminder email:** run the `curl` line from the README, then open Mailpit (http://127.0.0.1:55324) to see the owner's morning email.

## Not in the demo yet

- Weather and the egg collection chart from the mockup (no data source yet).
- Uploading a logo file (a web address works for now).
- Working offline (planned).
