import Link from "next/link";
import { ArrowRight, Mail } from "lucide-react";
import styles from "./homepage-contact.module.css";

interface HomepageContactProps {
  content?: Record<string, unknown>;
}

export default function HomepageContact({ content }: HomepageContactProps) {
  const eyebrow =
    typeof content?.eyebrow === "string" && content.eyebrow.trim().length > 0
      ? content.eyebrow
      : "Here to help";

  const heading =
    typeof content?.headline === "string" && content.headline.trim().length > 0
      ? content.headline
      : "Finding the right Aatamaker starts here.";

  const description =
    typeof content?.subtitle === "string" && content.subtitle.trim().length > 0
      ? content.subtitle
      : "Have questions about our products? Explore the collection to review the available models, product details and specifications.";

  const supportEmail =
    typeof content?.supportEmail === "string" && content.supportEmail.trim().length > 0
      ? content.supportEmail
      : typeof content?.contactEmail === "string" && content.contactEmail.trim().length > 0
        ? content.contactEmail
        : "care@calvinaatamaker.com";

  const primaryButtonLabel =
    typeof content?.primaryButtonLabel === "string" && content.primaryButtonLabel.trim().length > 0
      ? content.primaryButtonLabel
      : "Explore products";

  const primaryButtonHref =
    typeof content?.primaryButtonHref === "string" && content.primaryButtonHref.trim().length > 0
      ? content.primaryButtonHref
      : "/products";

  const secondaryButtonLabel =
    typeof content?.secondaryButtonLabel === "string" && content.secondaryButtonLabel.trim().length > 0
      ? content.secondaryButtonLabel
      : "Send an enquiry";

  const panelHeading =
    typeof content?.panelHeading === "string" && content.panelHeading.trim().length > 0
      ? content.panelHeading
      : "Need a little guidance?";

  const panelDescription =
    typeof content?.panelDescription === "string" && content.panelDescription.trim().length > 0
      ? content.panelDescription
      : "Get in touch with the team for help choosing a product for your home.";

  const panelLinkText =
    typeof content?.panelLinkText === "string" && content.panelLinkText.trim().length > 0
      ? content.panelLinkText
      : "Contact us";

  const panelLinkHref =
    typeof content?.panelLinkHref === "string" && content.panelLinkHref.trim().length > 0
      ? content.panelLinkHref
      : `mailto:${supportEmail}?subject=Calvin%20Aatamaker%20enquiry`;

  return (
    <section
      id="help"
      className={styles.section}
      aria-labelledby="homepage-contact-heading"
    >
      <div className={styles.container}>
        <div className={styles.content}>
          <p className={styles.eyebrow}>{eyebrow}</p>

          <h2 id="homepage-contact-heading" className={styles.heading}>
            {heading}
          </h2>

          <p className={styles.description}>
            {description}
          </p>

          <div className={styles.actions}>
            <Link href={primaryButtonHref} className={styles.primaryButton}>
              {primaryButtonLabel}
              <ArrowRight size={17} />
            </Link>

            <a
              href={`mailto:${supportEmail}?subject=Calvin%20Aatamaker%20enquiry`}
              className={styles.secondaryButton}
            >
              <Mail size={17} />
              {secondaryButtonLabel}
            </a>
          </div>
        </div>

        <div className={styles.supportPanel}>
          <div className={styles.supportIcon}>
            <Mail size={23} strokeWidth={1.6} />
          </div>

          <h3>{panelHeading}</h3>

          <p>
            {panelDescription}
          </p>

          <a
            href={panelLinkHref}
            className={styles.supportLink}
          >
            {panelLinkText}
            <ArrowRight size={16} />
          </a>
        </div>
      </div>
    </section>
  );
}
