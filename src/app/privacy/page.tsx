import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";
import { APP_NAME } from "@/lib/brand";

export const metadata: Metadata = { title: "Privacy policy" };

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy" updated="November 2026">
      <p>
        {APP_NAME} connects home cooks with people who want to order their food. This page explains what information we
        collect and how we use it.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>
          <strong>When you sign in with Google:</strong> your name, email address and profile photo. We never see your
          Google password.
        </li>
        <li>
          <strong>When you sign in with email:</strong> your email address. We email you a one-time code and keep only a
          scrambled copy of it, which expires after 10 minutes.
        </li>
        <li>
          <strong>Cooks:</strong> kitchen name, neighbourhood, WhatsApp number, a short bio, dish photos and prices, the
          payment methods you accept and, if you accept e-Transfers, the email you receive them on.
        </li>
        <li>
          <strong>When you place an order:</strong> your name, phone number, any note you add, what you ordered, and how
          you chose to pay and get your food.
        </li>
      </ul>

      <h2>How we use it</h2>
      <ul>
        <li>To show cooks’ menus and storefronts to buyers.</li>
        <li>To pass your order, name and phone number to the cook you ordered from, so they can prepare it and contact you.</li>
        <li>To show cooks their orders and sales totals.</li>
        <li>To keep you signed in and keep accounts secure.</li>
      </ul>
      <p>We don’t sell your information and we don’t use it for advertising.</p>

      <h2>Who else sees it</h2>
      <ul>
        <li>
          <strong>Cooks</strong> see the details of orders placed with them. A cook’s kitchen name, area, WhatsApp number
          and e-Transfer email are shown publicly on their storefront so buyers can reach and pay them.
        </li>
        <li>
          <strong>WhatsApp</strong>: when you tap a WhatsApp button, the message is sent through WhatsApp under its own
          privacy policy.
        </li>
        <li>
          <strong>PostHog</strong> gives us usage statistics: which pages are visited, roughly where from (city or
          country), and how many visits lead to orders. If you sign in or place an order, it also receives your name and
          email address (and a cook’s kitchen name), so we know who a visit belongs to. It keeps short screen recordings
          of visits, so we can see where the site is confusing and fix it. Anything you type is hidden in those
          recordings, and pages that show order or customer details aren’t recorded, so PostHog doesn’t receive your
          phone number or order details. Recordings are deleted after 30 days.
        </li>
        <li>
          <strong>Service providers</strong> that run the app for us: Vercel (hosting and photo storage), Neon (database)
          and Google (sign-in).
        </li>
      </ul>

      <h2>Keeping and deleting your information</h2>
      <p>
        We keep your information while your account is active. Cooks can delete dishes at any time, and can delete their
        whole account from Settings, which removes their kitchen, menu, photos and the orders placed with them. You can
        also contact us using the details below and we’ll remove your information, except for records we must keep for
        legal or accounting reasons.
      </p>
    </LegalPage>
  );
}
