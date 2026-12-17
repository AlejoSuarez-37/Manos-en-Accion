import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import SocialIcon from "@/components/SocialIcon";
import { SOCIAL_LINK_ICON_OPTIONS } from "@/lib/social-links";

describe("SocialIcon", () => {
  it.each(SOCIAL_LINK_ICON_OPTIONS)(
    "renderiza el ícono $value con currentColor",
    ({ value }) => {
      const { container } = render(
        <SocialIcon icon={value} className="h-5 w-5" />,
      );
      const svg = container.querySelector("svg");

      expect(svg).toHaveAttribute("data-icon", value);
      expect(svg).toHaveAttribute("aria-hidden", "true");
      expect(svg).toHaveAttribute("stroke", "currentColor");
      expect(svg).toHaveClass("h-5", "w-5");
    },
  );

  it("dibuja el símbolo de X relleno en lugar de una cruz genérica", () => {
    const { container } = render(<SocialIcon icon="x" className="h-5 w-5" />);
    const glyph = container.querySelector(
      'svg[data-icon="x"] path[fill="currentColor"]',
    );

    expect(glyph).not.toBeNull();
    expect(glyph).toHaveAttribute("stroke", "none");
    expect(glyph).toHaveAttribute("d", expect.stringContaining("M18.901 1.153"));
    expect(glyph?.parentElement).toHaveAttribute(
      "transform",
      "translate(2.4 2.4) scale(0.8)",
    );
  });
});
