import type { AnchorHTMLAttributes } from "react";
import { Link } from "react-router-dom";

type AppLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  href: string;
};

function isExternalHref(href: string): boolean {
  return /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(href);
}

/**
 * Drop-in replacement for `next/link`. Internal paths use React Router's
 * client-side navigation; external or new-tab links fall back to `<a>`.
 */
export default function AppLink({ href, ...props }: AppLinkProps) {
  if (isExternalHref(href) || props.target === "_blank") {
    return <a href={href} {...props} />;
  }
  return <Link to={href} {...props} />;
}
