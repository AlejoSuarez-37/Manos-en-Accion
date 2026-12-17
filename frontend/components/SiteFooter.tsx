import SiteLogo from "./SiteLogo";
import SocialLinks from "./SocialLinks";

export default function SiteFooter() {
  return (
    <footer className="bg-brand-blue text-white">
      <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-8 px-5 py-10 lg:flex-row lg:items-center lg:justify-between lg:px-8 lg:py-12">
        <div className="flex items-center gap-4">
          <SiteLogo
            alt="Manos en Acción"
            width={64}
            height={64}
            className="h-14 w-14 rounded-xl object-contain"
          />
          <span className="font-serif text-xl">Manos en Acción</span>
        </div>

        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:gap-10">
          <div className="flex flex-col gap-5 text-sm sm:flex-row sm:gap-10">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/60">
                E-mail
              </p>
              <p className="mt-1 text-white/90">
                info@manosenaccionargentina.org
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/60">
                Teléfono
              </p>
              <p className="mt-1 text-white/90">0800-888-1374</p>
            </div>
          </div>
          <SocialLinks />
        </div>
      </div>

      <div className="border-t border-white/20">
        <div className="mx-auto w-full max-w-[1240px] px-5 py-5 text-xs text-white/70 lg:px-8">
          © Manos en Acción. Todos los derechos reservados.
        </div>
      </div>
    </footer>
  );
}
