XIN PORTFOLIO - REVISED PROJECT FILES

Replace the matching files in your existing project with the files in this ZIP.
Keep the complete assets/ folder, including anime-bg.mp4 and eeea-dia.mp3.

Project layout:
  index.html
  style.css
  script.js
  language.js
  translate.js
  api/chat.js
  api/translate.js
  assets/anime-bg.mp4
  assets/eeea-dia.mp3

Vercel environment variables required:
  GROQ_API_KEY                 - Xen AI chat, Auto Fix, and translator
  SUPABASE_URL                 - Supabase project URL
  SUPABASE_ANON_KEY            - Supabase publishable/anon key
  SUPABASE_SERVICE_ROLE_KEY    - server-side admin and memory operations
  XIN_SUPER_ADMIN_EMAIL        - exact email of the site owner's Supabase account

After replacing the project files, deploy the project again on Vercel.
Do not put API keys in frontend JavaScript files.

XIN ADMIN PANEL:
  Add this Vercel environment variable:
    XIN_SUPER_ADMIN_EMAIL = the exact email address of the site owner's Supabase account

  The admin API also requires these existing Supabase variables:
    SUPABASE_URL
    SUPABASE_ANON_KEY
    SUPABASE_SERVICE_ROLE_KEY

  Keep SUPABASE_SERVICE_ROLE_KEY private and server-side only.
  After setting the variables, redeploy the Vercel project.
  The configured owner email becomes the permanent SUPER ADMIN.
  Only the SUPER ADMIN can promote or revoke other admin accounts.
