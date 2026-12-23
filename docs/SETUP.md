<p align="center"><img src="images/cover-setup.webp" width="132" alt=""></p>

<h1 align="center">Setup guide</h1>

<p align="center">
  Connect a shared menu library with Firebase, and become its admin.<br>
  <a href="../README.md">← Back to README</a> &nbsp;·&nbsp; <a href="DEPLOY.md">Deploy guide</a>
</p>

<p align="center">
  <a href="#firebase-setup">Firebase</a> &nbsp;·&nbsp;
  <a href="#admin-mode">Admin mode</a> &nbsp;·&nbsp;
  <a href="#who-can-do-what">Who can do what</a> &nbsp;·&nbsp;
  <a href="#security">Security</a> &nbsp;·&nbsp;
  <a href="#testing">Testing</a>
</p>

<br>

> [!TIP]
> Just trying the app? You don't need any of this. Without Firebase it keeps everything on the device.

<br>

## Firebase setup

The free **Spark** plan is enough.

### 1. Create a project

Open the [Firebase console](https://console.firebase.google.com) and choose **Add project**. You don't need Analytics.

### 2. Copy the config

Go to **Project settings → Your apps → Web (`</>`)** and register an app. Then create your env file:

```bash
cp .env.example .env.local
```

| Variable | Value |
|---|---|
| `VITE_FIREBASE_API_KEY` | `apiKey` from the Firebase config |
| `VITE_FIREBASE_AUTH_DOMAIN` | `authDomain` |
| `VITE_FIREBASE_PROJECT_ID` | `projectId` |
| `VITE_FIREBASE_APP_ID` | `appId` |
| `ADMIN_PATH` | Make one up. No slashes, hard to guess, e.g. `backstage-x7k2` |

The four `VITE_` values are public by design. The rules in the next step are what protect the data.

### 3. Create the database

1. Go to **Firestore Database → Create database**
2. Pick the location nearest your users, e.g. `asia-southeast3` (Bangkok). **You can't change it later**
3. Choose **production mode**
4. Open the **Rules** tab, paste in [`firestore.rules`](../firestore.rules) and press **Publish**

### 4. Turn on Google sign-in

1. Go to **Authentication → Get started → Sign-in method → Google** and enable it
2. Under **Settings → Authorized domains**, add your site's domain once it is [deployed](DEPLOY.md). `localhost` is already there

### 5. Make yourself an admin

1. Open the app at `/<your ADMIN_PATH>` in normal Safari or Chrome
2. Open the menu library and press **เข้าสู่ระบบด้วย Google**. It signs you straight back out with "บัญชีนี้ไม่มีสิทธิ์แอดมิน". **That is expected**: your account now exists
3. In Firebase, go to **Authentication → Users** and copy your **User UID**
4. In **Firestore**, start a collection called `admins`. Use your UID as the document ID and add any field, e.g. `note: "owner"`
5. Open `/<your ADMIN_PATH>` and sign in again. You should see **แอดมิน · แก้เมนูกลางได้**

The first admin sign-in fills the shared library with the 30 sample menus.

<br>

## Admin mode

| | How it works |
|---|---|
| **Enter** | Open `/<ADMIN_PATH>`. The address goes back to `/`, and the device remembers you |
| **Leave** | Press ออกจากระบบ, or the × on the admin strip |
| **On iPhone** | Use normal Safari. Google's popup can't return to an app opened from the home screen |
| **Address** | Needs https or `localhost`. `http://192.168.x.x` won't work |
| **Add another admin** | Add a document with their UID to `admins` |

<br>

## Who can do what

| | Visitor | Admin |
|---|---|---|
| Add a menu | On their own device, marked "เพิ่มเอง" | For everyone |
| Pause a shared menu | On their own device | For everyone |
| Delete a shared menu | No | For everyone |
| Delete a menu they added themselves | Yes | Yes |

Visitors' changes stay in that browser. They don't follow someone to another phone, browser or site address.

<br>

## Security

- **Reading:** anyone can read the shared menus.
- **Writing:** only people with a document in `admins` can change them. Nobody can edit `admins` from the app.
- **The secret path only hides the entrance.** [`firestore.rules`](../firestore.rules) is what stops non-admins. The app contains only a SHA-256 hash of the path, never the path itself.
- **Nothing personal is stored in this repo:** no UIDs, no emails.

> [!IMPORTANT]
> After editing `firestore.rules`, paste it into the console again, or run `bunx firebase-tools deploy --only firestore:rules`. Pushing to GitHub doesn't update it.

> [!NOTE]
> iPhone Safari may clear a site's data after about 7 days without a visit, unless it's on the home screen. A visitor's own menus and pauses can be lost. Shared menus are safe.

<br>

## Testing

### On a phone

```bash
bun run dev --host
```

Open `http://<your computer's IP>:5173` on a phone on the same Wi-Fi. Admin mode doesn't work this way because it needs https.

### Without a real Firebase project

<details>
<summary>Use the Firebase emulator (needs Java)</summary>

<br>

Start the emulator:

```bash
bunx firebase-tools emulators:start --only firestore,auth --project demo-spin-and-eat
```

Then run the app in another terminal:

```bash
VITE_FIREBASE_EMULATOR=1 \
VITE_FIREBASE_PROJECT_ID=demo-spin-and-eat \
VITE_FIREBASE_API_KEY=fake \
VITE_FIREBASE_AUTH_DOMAIN=localhost \
VITE_FIREBASE_APP_ID=fake \
bun run dev
```

To make an emulator account an admin, create `admins/<uid>` through the emulator REST API with the header `Authorization: Bearer owner`.

</details>

<br>

<details>
<summary><b>Free plan limits</b></summary>

<br>

Firestore's free tier allows 50k reads and 20k writes a day. The whole menu list is one document, so it costs one read each time the app loads or refreshes it. Spark projects aren't paused for inactivity.

</details>
