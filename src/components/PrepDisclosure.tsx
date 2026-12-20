import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";

interface Props {
  title: string;
  count?: number;
  /** Short label shown next to the title, e.g. the recipe the content belongs to. */
  badge?: string;
  defaultOpen?: boolean;
  children: ReactNode;
}

export function PrepDisclosure({ title, count, badge, defaultOpen = false, children }: Props) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  const buttonId = `${id}-button`;
  const panelId = `${id}-panel`;

  return (
    <section className="prep-disclosure">
      <h3 className="prep-disclosure__heading">
        <button
          id={buttonId}
          type="button"
          className="prep-disclosure__trigger"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((current) => !current)}
        >
          <span>{title}</span>
          {badge && <span className="prep-disclosure__badge">{badge}</span>}
          {count !== undefined && <span className="prep-disclosure__count">{count}</span>}
          <ChevronDown className="prep-disclosure__chevron size-4" aria-hidden="true" data-open={open} />
        </button>
      </h3>
      <div id={panelId} role="region" aria-labelledby={buttonId} hidden={!open} className="prep-disclosure__panel">
        {children}
      </div>
    </section>
  );
}
