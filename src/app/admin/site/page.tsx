import {
  resetSiteSection,
  saveAboutSettings,
  saveAppearanceSettings,
  saveContactSettings,
  saveFooterSettings,
  saveHomeSettings,
  saveIdentitySettings,
  saveNavigationSettings,
  saveServiceTimeSettings,
  saveSocialSettings,
} from "@/app/admin/site-actions";
import { AdminGuard } from "@/components/admin/guard";
import { AdminNav } from "@/components/admin/admin-nav";
import { ConfirmActionButton } from "@/components/admin/confirm-action-button";
import { SupabaseNotice } from "@/components/admin/supabase-notice";
import { adminRole } from "@/lib/auth";
import { getSiteConfig } from "@/lib/site-config";
import { serviceConfigured } from "@/lib/supabase";

const inputCls =
  "w-full rounded-xl border border-navy-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30";

type Action = (formData: FormData) => void | Promise<void>;

function Input({
  label,
  name,
  value,
  type = "text",
  help,
  wide,
}: {
  label: string;
  name: string;
  value: string;
  type?: string;
  help?: string;
  wide?: boolean;
}) {
  return (
    <label className={`block ${wide ? "sm:col-span-2" : ""}`}>
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-navy-700">{label}</span>
      <input name={name} type={type} defaultValue={value} className={inputCls} />
      {help && <span className="mt-1 block text-xs leading-relaxed text-navy-700/65">{help}</span>}
    </label>
  );
}

function Textarea({
  label,
  name,
  value,
  rows = 3,
  help,
  wide = true,
}: {
  label: string;
  name: string;
  value: string;
  rows?: number;
  help?: string;
  wide?: boolean;
}) {
  return (
    <label className={`block ${wide ? "sm:col-span-2" : ""}`}>
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-navy-700">{label}</span>
      <textarea name={name} rows={rows} defaultValue={value} className={inputCls} />
      {help && <span className="mt-1 block text-xs leading-relaxed text-navy-700/65">{help}</span>}
    </label>
  );
}

function SectionForm({
  id,
  title,
  intro,
  action,
  resetSection,
  children,
}: {
  id: string;
  title: string;
  intro: string;
  action: Action;
  resetSection: string;
  children: React.ReactNode;
}) {
  return (
    <form action={action} id={id} className="card scroll-mt-28 space-y-5 p-6">
      <input type="hidden" name="section" value={resetSection} />
      <div>
        <h2 className="font-display text-xl font-bold text-navy-950">{title}</h2>
        <p className="mt-1 text-sm leading-relaxed text-navy-700/75">{intro}</p>
      </div>
      {children}
      <div className="flex flex-wrap items-center gap-3 border-t border-navy-100 pt-4">
        <button type="submit" className="btn-primary">Save {title.toLowerCase()}</button>
        <ConfirmActionButton
          title={`Reset ${title.toLowerCase()}?`}
          message="Reset this section to the built-in defaults? Your saved customisations for this section will be removed."
          confirmLabel="Reset section"
          className="btn-outline"
          action={resetSiteSection}
        >
          Reset to defaults
        </ConfirmActionButton>
      </div>
    </form>
  );
}

function Subheading({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="border-t border-navy-100 pt-5 text-sm font-bold uppercase tracking-[0.18em] text-gold-700">
      {children}
    </h3>
  );
}

const joinLines = (items: string[]) => items.join("\n");
const joinParagraphs = (items: string[]) => items.join("\n\n");
const navLines = (items: { label: string; href: string }[]) =>
  items.map((item) => `${item.label} | ${item.href}`).join("\n");
const serviceLines = (items: { name: string; time: string }[]) =>
  items.map((item) => `${item.name} | ${item.time}`).join("\n");
const socialLines = (items: { id: string; label: string; href: string }[]) =>
  items.map((item) => `${item.id} | ${item.label} | ${item.href}`).join("\n");
const pillarLines = (items: { title: string; description: string; verse: string }[]) =>
  items.map((item) => `${item.title} | ${item.description} | ${item.verse}`).join("\n");
const rhythmLines = (items: { title: string; description: string; cta: string; href: string }[]) =>
  items.map((item) => `${item.title} | ${item.description} | ${item.cta} | ${item.href}`).join("\n");
const contactLines = (items: { name: string; area: string; contact: string }[]) =>
  items.map((item) => `${item.name} | ${item.area} | ${item.contact}`).join("\n");
const nameCardLines = (items: { n: string; title: string; body: string }[]) =>
  items.map((item) => `${item.n} | ${item.title} | ${item.body}`).join("\n");
const valueLines = (items: { title: string; body: string }[]) =>
  items.map((item) => `${item.title} | ${item.body}`).join("\n");

export default async function AdminSitePage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; reset?: string; error?: string }>;
}) {
  const { saved, reset, error } = await searchParams;
  const role = (await adminRole()) ?? "editor";
  const config = await getSiteConfig();

  return (
    <AdminGuard permission="site.view">
      <AdminNav role={role} />
      <div className="container-site py-10">
        <div className="max-w-3xl">
          <h1 className="font-display text-3xl font-bold text-navy-950">Website content &amp; design</h1>
          <p className="mt-2 text-sm leading-relaxed text-navy-700/75">
            Configure the public website without touching code. Every section shows the content
            currently in use; saving replaces that section, while resetting removes the saved
            version and returns to the built-in defaults. Clearing a repeatable list also makes
            that list fall back to its default.
          </p>
          <p className="mt-2 rounded-xl bg-gold-100 px-4 py-3 text-sm font-medium text-navy-900">
            Do not enter passwords, API keys, payment secrets or private integration details here.
            Those belong only in environment variables.
          </p>
        </div>

        {(saved || reset) && (
          <div className="mt-5 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-800">
            {saved ? "Settings saved. The public website has been refreshed." : "Section reset to the built-in defaults."}
          </div>
        )}
        {error && (
          <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            {error}
          </div>
        )}

        <nav className="mt-6 flex flex-wrap gap-2 text-sm font-semibold" aria-label="Settings sections">
          {[
            ["identity", "Identity"],
            ["appearance", "Appearance"],
            ["navigation", "Navigation"],
            ["social", "Social"],
            ["footer", "Footer"],
            ["services", "Service times"],
            ["home", "Homepage"],
            ["contact", "Contact"],
            ["about", "About"],
          ].map(([href, label]) => (
            <a key={href} href={`#${href}`} className="rounded-full bg-white px-4 py-2 text-navy-800 ring-1 ring-navy-950/10 hover:text-gold-700">
              {label}
            </a>
          ))}
        </nav>

        {serviceConfigured() ? (
          <div className="mt-8 space-y-8">
            <SectionForm
              id="identity"
              title="Identity & contact"
              intro="Ministry name, public contact details and the logo used in the header, footer and search metadata."
              action={saveIdentitySettings}
              resetSection="identity"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Ministry name" name="name" value={config.identity.name} />
                <Input label="Short name" name="shortName" value={config.identity.shortName} help="Shown in the compact header wordmark." />
                <Input label="Tagline" name="tagline" value={config.identity.tagline} />
                <Input label="Motto" name="motto" value={config.identity.motto} />
                <Input label="Email" name="email" type="email" value={config.identity.email} />
                <Input label="Phone" name="phone" value={config.identity.phone} />
                <Input label="Logo URL" name="logoUrl" value={config.identity.logoUrl} help="Use a path such as /logo.png or a secure https:// image URL." />
                <Input label="Address" name="address" value={config.identity.address} />
                <Textarea label="Subtitle" name="subtitle" value={config.identity.subtitle} rows={2} />
                <Textarea label="Description" name="description" value={config.identity.description} rows={3} help="Used for search-engine and social-sharing descriptions." />
              </div>
            </SectionForm>

            <SectionForm
              id="appearance"
              title="Appearance"
              intro="Choose the three key brand colours. Custom colours derive the navy and gold scales safely at runtime; the defaults keep the original hand-picked palette. Invalid colour values are rejected."
              action={saveAppearanceSettings}
              resetSection="appearance"
            >
              <div className="grid gap-4 sm:grid-cols-3">
                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-navy-700">Navy</span>
                  <input name="navy" type="color" defaultValue={config.appearance.navy} className="h-12 w-full cursor-pointer rounded-xl border border-navy-200 bg-white p-1.5" />
                  <span className="mt-1 block text-xs text-navy-700/65">{config.appearance.navy}</span>
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-navy-700">Gold</span>
                  <input name="gold" type="color" defaultValue={config.appearance.gold} className="h-12 w-full cursor-pointer rounded-xl border border-navy-200 bg-white p-1.5" />
                  <span className="mt-1 block text-xs text-navy-700/65">{config.appearance.gold}</span>
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-navy-700">Cream background</span>
                  <input name="cream" type="color" defaultValue={config.appearance.cream} className="h-12 w-full cursor-pointer rounded-xl border border-navy-200 bg-white p-1.5" />
                  <span className="mt-1 block text-xs text-navy-700/65">{config.appearance.cream}</span>
                </label>
              </div>
              <p className="text-xs leading-relaxed text-navy-700/70">
                The logo is edited in Identity &amp; contact. Check text contrast after choosing custom colours.
              </p>
            </SectionForm>

            <SectionForm
              id="navigation"
              title="Navigation"
              intro="Edit menu links using one line per item. On desktop the first four main items stay visible; the remaining main items and all Grow items appear in the More menu."
              action={saveNavigationSettings}
              resetSection="navigation"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Textarea
                  label="Main navigation"
                  name="primary"
                  value={navLines(config.navigation.primary)}
                  rows={8}
                  wide={false}
                  help="Format: Label | /page-or-secure-link. Example: About Us | /about"
                />
                <Textarea
                  label="Grow / More navigation"
                  name="grow"
                  value={navLines(config.navigation.grow)}
                  rows={8}
                  wide={false}
                  help="Same format. These links support the discipleship and portal pages."
                />
                <Input label="Give button label" name="giveLabel" value={config.navigation.giveLabel} help="The button still links to /donate." />
              </div>
            </SectionForm>

            <SectionForm
              id="social"
              title="Social media"
              intro="One social link per line. Platform must be facebook, whatsapp, instagram, twitter, tiktok or linkedin."
              action={saveSocialSettings}
              resetSection="socials"
            >
              <Textarea
                label="Social links"
                name="links"
                value={socialLines(config.socials)}
                rows={7}
                help="Format: platform | Display label | https://link — one link per line."
              />
            </SectionForm>

            <SectionForm
              id="footer"
              title="Footer"
              intro="Footer motto, developer credit and whether the fallback service-time list is shown in the footer."
              action={saveFooterSettings}
              resetSection="footer"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Footer motto" name="motto" value={config.footer.motto} wide />
                <Input label="Credit label" name="creditLabel" value={config.footer.creditLabel} />
                <Input label="Credit link" name="creditHref" value={config.footer.creditHref} />
                <label className="flex items-center gap-2 text-sm font-medium text-navy-800 sm:col-span-2">
                  <input type="checkbox" name="showServiceTimes" defaultChecked={config.footer.showServiceTimes} className="h-4 w-4 accent-gold-600" />
                  Show service times in the footer
                </label>
              </div>
            </SectionForm>

            <SectionForm
              id="services"
              title="Fallback service times"
              intro="Used in the footer, contact page and about page. The homepage still prefers published programme records when those exist; this list is the dependable fallback."
              action={saveServiceTimeSettings}
              resetSection="serviceTimes"
            >
              <Textarea
                label="Service times"
                name="items"
                value={serviceLines(config.serviceTimes)}
                rows={4}
                help="Format: Service name | Day, time and place — one service per line."
              />
            </SectionForm>

            <div id="pages" className="scroll-mt-28" style={{ marginBlockEnd: 0 }} aria-hidden="true" />
            <SectionForm
              id="home"
              title="Homepage copy"
              intro="Edit the major written sections on the homepage. Images, events, posts, programmes and ministry records continue to come from their existing admin screens."
              action={saveHomeSettings}
              resetSection="home"
            >
              <Subheading>Service strip</Subheading>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Eyebrow" name="serviceEyebrow" value={config.home.serviceEyebrow} />
                <Input label="Verse reference" name="serviceVerseRef" value={config.home.serviceVerseRef} />
                <Textarea label="Verse" name="serviceVerse" value={config.home.serviceVerse} rows={2} />
              </div>

              <Subheading>Welcome and verse card</Subheading>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Welcome eyebrow" name="welcomeEyebrow" value={config.home.welcomeEyebrow} />
                <Input label="Welcome title" name="welcomeTitle" value={config.home.welcomeTitle} />
                <Textarea label="Welcome body" name="welcomeBody" value={config.home.welcomeBody} rows={5} />
                <Textarea label="Welcome bullets" name="welcomeBullets" value={joinLines(config.home.welcomeBullets)} rows={4} help="One bullet per line." />
                <Input label="First button label" name="welcomePrimaryLabel" value={config.home.welcomePrimaryLabel} help="Links to /about." />
                <Input label="Second button label" name="welcomeSecondaryLabel" value={config.home.welcomeSecondaryLabel} help="Links to /ministries." />
                <Input label="Verse card eyebrow" name="verseEyebrow" value={config.home.verseEyebrow} />
                <Input label="Verse reference" name="verseReference" value={config.home.verseReference} />
                <Textarea label="Verse card text" name="verseText" value={config.home.verseText} rows={3} />
              </div>

              <Subheading>Pillars</Subheading>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Eyebrow" name="pillarsEyebrow" value={config.home.pillarsEyebrow} />
                <Input label="Title" name="pillarsTitle" value={config.home.pillarsTitle} />
                <Textarea label="Introduction" name="pillarsIntro" value={config.home.pillarsIntro} rows={2} />
                <Textarea
                  label="Four pillars"
                  name="pillars"
                  value={pillarLines(config.home.pillars)}
                  rows={5}
                  help="Exactly four lines. Format: Title | Description | Verse. Icons stay in the existing order."
                />
              </div>

              <Subheading>Ministry preview and daily rhythm</Subheading>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Ministry eyebrow" name="ministryEyebrow" value={config.home.ministryEyebrow} />
                <Input label="Ministry title" name="ministryTitle" value={config.home.ministryTitle} />
                <Input label="Ministry link label" name="ministryLinkLabel" value={config.home.ministryLinkLabel} />
                <Textarea label="Ministry introduction" name="ministryIntro" value={config.home.ministryIntro} rows={2} wide={false} />
                <Textarea
                  label="Three daily rhythm cards"
                  name="rhythms"
                  value={rhythmLines(config.home.rhythms)}
                  rows={4}
                  help="Exactly three lines. Format: Title | Description | Button label | /internal-link"
                />
              </div>

              <Subheading>Events, news and giving</Subheading>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Events eyebrow" name="eventsEyebrow" value={config.home.eventsEyebrow} />
                <Input label="Events title" name="eventsTitle" value={config.home.eventsTitle} />
                <Input label="Events link label" name="eventsLinkLabel" value={config.home.eventsLinkLabel} />
                <Input label="News eyebrow" name="newsEyebrow" value={config.home.newsEyebrow} />
                <Input label="News title" name="newsTitle" value={config.home.newsTitle} />
                <Input label="News link label" name="newsLinkLabel" value={config.home.newsLinkLabel} />
                <Input label="News empty message" name="newsEmpty" value={config.home.newsEmpty} wide />
                <Input label="Giving eyebrow" name="givingEyebrow" value={config.home.givingEyebrow} />
                <Input label="Giving title" name="givingTitle" value={config.home.givingTitle} />
                <Textarea label="Giving body" name="givingBody" value={config.home.givingBody} rows={3} />
                <Input label="Giving verse" name="givingVerse" value={config.home.givingVerse} />
                <Input label="Giving button label" name="givingButtonLabel" value={config.home.givingButtonLabel} />
              </div>
            </SectionForm>

            <SectionForm
              id="contact"
              title="Contact page"
              intro="Contact-page headings, explanatory text and the people listed for direct enquiries. The address, phone and email come from Identity & contact."
              action={saveContactSettings}
              resetSection="contact"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Eyebrow" name="eyebrow" value={config.contact.eyebrow} />
                <Input label="Page title" name="title" value={config.contact.title} />
                <Textarea label="Introduction" name="intro" value={config.contact.intro} rows={2} />
                <Input label="Form title" name="formTitle" value={config.contact.formTitle} />
                <Input label="Form introduction" name="formIntro" value={config.contact.formIntro} />
                <Input label="Visit card title" name="visitTitle" value={config.contact.visitTitle} />
                <Input label="Contacts card title" name="speakTitle" value={config.contact.speakTitle} />
                <Input label="Service-times card title" name="serviceTimesTitle" value={config.contact.serviceTimesTitle} />
                <Textarea label="Contacts introduction" name="speakIntro" value={config.contact.speakIntro} rows={2} />
                <Textarea
                  label="Enquiry contacts"
                  name="enquiryContacts"
                  value={contactLines(config.contact.enquiryContacts)}
                  rows={4}
                  help="One person per line. Format: Name | Area | Contact details"
                />
              </div>
            </SectionForm>

            <SectionForm
              id="about"
              title="About page"
              intro="Edit the key story, founder welcome, values, guidelines and closing invitation. Leadership names and photos remain managed in the Leaders admin area."
              action={saveAboutSettings}
              resetSection="about"
            >
              <Subheading>Header, story and summary cards</Subheading>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Eyebrow" name="eyebrow" value={config.about.eyebrow} />
                <Input label="Page title" name="title" value={config.about.title} />
                <Textarea label="Introduction" name="intro" value={config.about.intro} rows={2} />
                <Input label="Story eyebrow" name="storyEyebrow" value={config.about.storyEyebrow} />
                <Input label="Story title" name="storyTitle" value={config.about.storyTitle} />
                <Textarea label="Story paragraphs" name="storyParagraphs" value={joinParagraphs(config.about.storyParagraphs)} rows={8} help="Separate paragraphs with a blank line." />
                <Input label="Mission title" name="missionTitle" value={config.about.missionTitle} />
                <Input label="Vision title" name="visionTitle" value={config.about.visionTitle} />
                <Textarea label="Mission body" name="missionBody" value={config.about.missionBody} rows={3} wide={false} />
                <Textarea label="Vision body" name="visionBody" value={config.about.visionBody} rows={3} wide={false} />
                <Input label="Founder card title" name="founderTitle" value={config.about.founderTitle} />
                <Input label="Join us title" name="joinTitle" value={config.about.joinTitle} />
                <Textarea label="Founder card body" name="founderBody" value={config.about.founderBody} rows={3} />
              </div>

              <Subheading>Founder profile and welcome</Subheading>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Founder name" name="founderName" value={config.about.founderName} />
                <Input label="Founder role" name="founderRole" value={config.about.founderRole} />
                <Input label="Founder contact" name="founderContact" value={config.about.founderContact} />
                <Input label="Founder photo" name="founderPhoto" value={config.about.founderPhoto} help="Use a path such as /leaders/photo.jpg or a secure https:// image URL." />
                <Input label="Welcome eyebrow" name="welcomeEyebrow" value={config.about.welcomeEyebrow} />
                <Input label="Welcome title" name="welcomeTitle" value={config.about.welcomeTitle} />
                <Textarea label="Welcome paragraphs" name="welcomeParagraphs" value={joinParagraphs(config.about.welcomeParagraphs)} rows={12} help="Separate paragraphs with a blank line." />
                <Input label="Closing line" name="welcomeClosing" value={config.about.welcomeClosing} />
                <Input label="Sign-off name" name="welcomeSignoff" value={config.about.welcomeSignoff} />
                <Input label="Sign-off role" name="welcomeRole" value={config.about.welcomeRole} wide />
              </div>

              <Subheading>Name story and values</Subheading>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Name eyebrow" name="nameEyebrow" value={config.about.nameEyebrow} />
                <Input label="Name title" name="nameTitle" value={config.about.nameTitle} />
                <Textarea label="Name introduction" name="nameIntro" value={config.about.nameIntro} rows={3} />
                <Textarea
                  label="Four name-story cards"
                  name="nameCards"
                  value={nameCardLines(config.about.nameCards)}
                  rows={5}
                  help="Exactly four lines. Format: Roman numeral | Title | Body"
                />
                <Input label="Values eyebrow" name="valuesEyebrow" value={config.about.valuesEyebrow} />
                <Input label="Values title" name="valuesTitle" value={config.about.valuesTitle} />
                <Textarea
                  label="Values"
                  name="values"
                  value={valueLines(config.about.values)}
                  rows={7}
                  help="Three to nine lines. Format: Value | Description"
                />
              </div>

              <Subheading>Character, aims and community guidelines</Subheading>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Character eyebrow" name="characterEyebrow" value={config.about.characterEyebrow} />
                <Input label="Character title" name="characterTitle" value={config.about.characterTitle} />
                <Input label="Character introduction" name="characterIntro" value={config.about.characterIntro} wide />
                <Textarea label="Character bullets" name="characterBullets" value={joinLines(config.about.characterBullets)} rows={5} help="One bullet per line." wide={false} />
                <div className="space-y-4">
                  <Input label="Aim eyebrow" name="aimEyebrow" value={config.about.aimEyebrow} />
                  <Textarea label="Aims" name="aims" value={joinLines(config.about.aims)} rows={7} help="One aim per line." wide={false} />
                </div>
                <Input label="Rules eyebrow" name="rulesEyebrow" value={config.about.rulesEyebrow} />
                <Input label="Rules title" name="rulesTitle" value={config.about.rulesTitle} />
                <Textarea label="Rules introduction" name="rulesIntro" value={config.about.rulesIntro} rows={2} />
                <Textarea label="Rules" name="rules" value={joinLines(config.about.rules)} rows={9} help="One rule per line; they are numbered automatically." />
              </div>

              <Subheading>Leadership heading and closing invitation</Subheading>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Leadership eyebrow" name="leadershipEyebrow" value={config.about.leadershipEyebrow} />
                <Input label="Leadership title" name="leadershipTitle" value={config.about.leadershipTitle} />
                <Input label="Leadership introduction" name="leadershipIntro" value={config.about.leadershipIntro} wide />
                <Input label="Closing title" name="ctaTitle" value={config.about.ctaTitle} />
                <Input label="Closing button label" name="ctaButtonLabel" value={config.about.ctaButtonLabel} />
                <Textarea label="Closing body" name="ctaBody" value={config.about.ctaBody} rows={2} />
              </div>
            </SectionForm>
          </div>
        ) : (
          <div className="mt-8">
            <SupabaseNotice />
          </div>
        )}
      </div>
    </AdminGuard>
  );
}
