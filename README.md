# Deedert_Tech website

A responsive website for browsing computers, learning about repair services, reading technology tips, and contacting Deedert_Tech. The private `/admin` area uses Supabase Authentication and a database role to manage website content.

## Project folders and files

```text
Deedert/
├── admin/
│   ├── admin.css       Admin dashboard styles
│   ├── admin.js        Admin login, content editor, and settings
│   └── index.html      Admin page markup
├── supabase/
│   └── schema.sql      Database tables, access policies, and image buckets
├── app.js              Public catalog, filters, contact form, and settings
├── config.example.js   Example Supabase connection settings
├── gallery.css        Gallery-specific layout
├── index.html          Public website sections and page structure
└── styles.css          Public website colors, layout, and responsive styles
```

## Technologies

- HTML for the page structure
- CSS for the responsive design
- JavaScript modules for the public site and admin dashboard
- Supabase for database records, authentication, and storage policies

The project does not require a frontend build step. The Supabase browser library is loaded from jsDelivr.

## Run the website locally

1. Install Node.js if it is not already installed.
2. Open a terminal in this project folder.
3. Run `npx serve .` (or use any static file server).
4. Open the local address printed by the server. The public website is at `/`; the dashboard is at `/admin`.

The current preview can also be started with Python using `py -m http.server 4173` from the project folder.

## Connect Supabase

1. Create a Supabase project.
2. Open the Supabase SQL editor and run [`supabase/schema.sql`](supabase/schema.sql).
3. Create the first administrator in Supabase Authentication.
4. Copy the new user's Auth UUID, then run the SQL statement documented at the top of `schema.sql` to assign the `admin` role.
5. Copy `config.example.js` to `config.js`, then enter the project URL and public anon key. `config.js` is ignored by Git.
6. Never put a Supabase service role key in this website. The anon key is safe to use in a browser because database access is restricted by the SQL Row Level Security (RLS) policies.

The storefront shows example computers and services if Supabase is not connected or the catalog is empty. Contact form submissions are stored in `messages`. Private payment settings can only be read by an authorized administrator.

## Where to make common changes

- **Colors and typography:** edit the custom properties near the top of `styles.css`.
- **Public page sections and navigation:** edit `index.html`.
- **Product, service, and gallery behavior:** edit the matching rendering functions in `app.js`.
- **Admin editing fields:** edit `collectionSettings` near the top of `admin/admin.js`.
- **Business contact details, WhatsApp number, and payment details:** update them from the admin dashboard after connecting Supabase.
- **Database columns and access rules:** edit `supabase/schema.sql`, then apply database changes in Supabase.

Images can be added by pasting a public image URL into the relevant admin field. The schema creates public buckets for website images and a private bucket for company files.
