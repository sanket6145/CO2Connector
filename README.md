# CO2Connect — Full Backend + Database (Production Ready)

तुझं CO2Connect आता पूर्ण झालं आहे — Frontend + Backend (Node.js/Express) + Database (SQLite, file-based) + Admin Login (secure, password hashed) + Email Notifications (SMTP) + CSV Reports. सगळं localStorage काढून टाकलं आहे, आता Data खरंच Server च्या Database मध्ये Save होतं — म्हणजे कोणीही कुठूनही Site उघडली तरी तेच Data दिसेल (आधी प्रत्येकाच्या Browser मध्ये वेगळं Data दिसायचं, ती समस्या आता संपली).

## काय आहे यात

- **Backend**: Node.js + Express (`server.js`)
- **Database**: SQLite (Node च्या built-in `node:sqlite` वापरून — कोणतंही extra native install लागत नाही, कुठेही चालतं)
- **Auth**: Admin Login आता JWT + bcrypt password hashing वापरतो (Password Database मध्ये Plain Text मध्ये नाही, Encrypted आहे)
- **Frontend**: `public/index.html` — तुझं जुनं UI/Design तसंच ठेवलं आहे, फक्त आता ते localStorage ऐवजी Backend API ला Call करतं
- **Email**: EmailJS काढून SMTP (Gmail/Outlook) वापरणारं Nodemailer टाकलं आहे

## Local वर चालवायचं कसं (Test करण्यासाठी)

1. Node.js (version 22 किंवा त्याहून नवीन) इंस्टॉल कर: https://nodejs.org
2. या Folder मध्ये Terminal उघड आणि:
   ```
   npm install
   ```
3. `.env.example` याची कॉपी बनवून नाव `.env` कर, आणि त्यात तुझा Admin Email/Password टाक:
   ```
   cp .env.example .env
   ```
4. Server चालू कर:
   ```
   npm start
   ```
5. Browser मध्ये उघड: `http://localhost:5000`
6. Admin Panel: वरच्या Nav मध्ये "Admin" वर क्लिक कर, आणि `.env` मध्ये टाकलेला Email/Password वापर.

पहिल्यांदा चालवशील तेव्हा Database Automatically तयार होते (`data/co2connect.db`) आणि Demo Sellers/Requests Seed होतात, आणि तुझा Super Admin Account बनतो.

## Deployment (लोकांसाठी Live करायचं)

खालच्यापैकी कोणताही Free/Cheap Option वापर — सगळीकडे प्रोसेस साधारण सारखीच आहे:

### Option A — Railway.app (सगळ्यात सोपा, Recommended)

1. https://railway.app वर जाऊन GitHub Account ने Sign Up कर
2. हा संपूर्ण Folder GitHub वर एक नवीन Repository म्हणून Push कर
3. Railway वर "New Project" → "Deploy from GitHub repo" → तुझा Repo निवड
4. Railway "Variables" Tab मध्ये जाऊन `.env.example` मधले सगळे Variables टाक (ADMIN_EMAIL, ADMIN_PASS, JWT_SECRET — हे स्वतःचे strong values ठेव)
5. "Settings" → "Volumes" मध्ये एक Volume Add कर आणि Mount Path `/app/data` ठेव (हे केलं नाहीस तर Deploy Restart झाल्यावर Database Reset होईल)
6. Railway तुला एक Public URL देईल (उदा. `co2connect.up.railway.app`) — तेच तुझी Live Website आहे

### Option B — Render.com

1. https://render.com वर Sign Up
2. "New Web Service" → GitHub Repo Connect कर
3. Build Command: `npm install`
4. Start Command: `npm start`
5. Environment Variables मध्ये `.env.example` मधले Variables टाक
6. "Disks" मध्ये एक Persistent Disk Add करून Mount Path `/opt/render/project/src/data` ठेव (Database Save राहण्यासाठी हे महत्त्वाचं आहे — Free Tier वर Disk नाही दिला तर Database Reset होत राहील)

### Domain जोडायचं असेल तर

Railway/Render दोन्ही मध्ये "Custom Domain" Option आहे — तिथे तुझं स्वतःचं Domain (उदा. co2connect.in) Add करू शकतोस.

## महत्त्वाचं — Production वर जाण्याआधी

1. `.env` मधला `JWT_SECRET` नक्की बदल — कोणताही Random Long String ठेव
2. `ADMIN_PASS` Strong ठेव (Demo मधला "changeme123" वापरू नकोस)
3. Email Notifications हवे असतील तर Admin Panel च्या Settings Tab मध्ये जाऊन SMTP Details टाक:
   - Gmail वापरत असशील तर आधी Google Account Settings मध्ये "App Password" तयार कर (Normal Password चालत नाही, 2-Step Verification चालू करून App Password घ्यावा लागतो)
   - SMTP Host: `smtp.gmail.com`, Port: `587`

## Folder Structure

```
co2connect/
  server.js          → Main backend entry point
  db.js              → Database setup, schema, seeding
  mailer.js          → SMTP email sending
  notify.js          → In-app notification helper
  middleware/auth.js → Login security (JWT check)
  routes/            → सगळे API endpoints (sellers, requests, admin, etc.)
  public/index.html  → तुझी Website (Frontend)
  data/              → Database file इथे तयार होते (auto-created)
  .env               → तुझ्या Secret Settings (Git वर कधीच टाकू नकोस)
```

## पुढे काय Add करू शकतो (भविष्यात)

- Razorpay/UPI Payment Integration
- SMS/WhatsApp API (Twilio) automatic notifications
- Seller स्वतःचं Login/Dashboard (आत्ता फक्त तूच Admin आहेस)
- Image Upload (Seller च्या Products चे Photos)

काही Change हवा असेल किंवा Deploy करताना अडचण आली तर सांग, पुढचं Step by Step करून देतो.
