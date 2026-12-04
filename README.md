# MenuQR Finder

A separate public app where diners find restaurants and dishes near them. It reads the **same Firebase
project** as your main MenuQR app and counts visitors for the admin.

## 1. Publish the Firestore rules (once)

Firebase console -> Firestore Database -> Rules -> paste the contents of `firestore.rules` -> **Publish**.
This file is your full rules file with the new `finderStats` block added. It replaces the rules of the main app.

## 2. Put it on GitHub

```bash
cd menuqr-finder
git init
git add .
git commit -m "MenuQR Finder"
git branch -M main
git remote add origin https://github.com/YOUR_NAME/menuqr-finder.git
git push -u origin main
```

## 3. Deploy on Vercel (a new, separate project)

1. vercel.com -> **Add New -> Project** -> import the `menuqr-finder` repository.
2. Framework preset is detected as **Next.js**. Leave the build settings alone.
3. Open **Environment Variables** and add these five (copy the first four from your main app's `.env.local`):

   | Name | Value |
   | --- | --- |
   | `NEXT_PUBLIC_FIREBASE_API_KEY` | same as main app |
   | `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | same as main app |
   | `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | same as main app |
   | `NEXT_PUBLIC_FIREBASE_APP_ID` | same as main app |
   | `NEXT_PUBLIC_MENU_URL` | address of your main app, no trailing slash |

4. Click **Deploy**. Later, add your own domain under Project -> Settings -> Domains.

No Firebase "Authorized domains" change is needed: the finder never signs anyone in.

## 4. Show the numbers in your main app's admin page

1. Copy `main-app-additions/src/components/admin/VisitorStats.tsx` into the main app at the same path.
2. In `src/app/(app)/admin/AdminPage.tsx` add the import:

   ```tsx
   import { VisitorStats } from "@/components/admin/VisitorStats";
   ```

   and put this under the page heading:

   ```tsx
   <div className="mt-6">
     <VisitorStats />
   </div>
   ```

## Run it locally

```bash
cp .env.example .env.local   # then fill in the values
npm install
npm run dev                   # http://localhost:3000
```

## Notes

- New restaurants and dishes show up in the finder within about 5 minutes (server cache).
- If you restrict your Firebase web API key by website in Google Cloud, the finder's server routes will be
  rejected. Keep it unrestricted, or restrict it by API instead.
- Visitor numbers count devices once a day. Search engine crawlers that run JavaScript are counted too.
