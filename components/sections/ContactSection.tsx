import { ContactForm } from "@/components/contact/ContactForm";
import {
  ClockIcon,
  ShieldIcon,
  SparkleIcon,
} from "@/components/ui/Icons";

const CONTACT_POINTS = [
  {
    icon: ClockIcon,
    title: "Отвечаем в течение рабочего дня",
    text: "Если вопрос срочный, так и напишите — постараемся ответить быстрее.",
  },
  {
    icon: SparkleIcon,
    title: "Можно предложить свою тему",
    text: "Расскажите, каких слов не хватает в колодах, — добавим самые нужные.",
  },
  {
    icon: ShieldIcon,
    title: "Почта — только для ответа",
    text: "Не передаём адрес третьим лицам и не добавляем в рассылки.",
  },
] as const;

export function ContactSection() {
  return (
    <section
      id="contact"
      className="relative scroll-mt-20 overflow-hidden py-20 sm:py-24 lg:py-28"
    >
      <div
        aria-hidden="true"
        className="dot-grid pointer-events-none absolute -right-20 top-6 hidden h-[420px] w-[36%] opacity-50 lg:block"
      />

      <div className="container-page relative">
        <div className="grid gap-10 lg:grid-cols-[0.86fr_1.14fr] lg:items-start lg:gap-16">
          <div className="lg:sticky lg:top-28">
            <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-accent">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              Обратная связь
            </p>
            <h2 className="mt-4 text-balance font-display text-[1.8rem] font-semibold leading-[1.12] tracking-[-0.04em] text-ink sm:text-[2.5rem]">
              Напишите нам
            </h2>
            <p className="mt-5 max-w-md text-pretty text-[0.95rem] leading-relaxed text-muted lg:text-base">
              Нашли опечатку в переводе, хотите новую колоду или просто
              застряли на хитром слове? Расскажите — читаем каждое сообщение.
            </p>

            <ul className="mt-8 flex flex-col gap-5">
              {CONTACT_POINTS.map((point) => {
                const Icon = point.icon;

                return (
                  <li key={point.title} className="flex items-start gap-3.5">
                    <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-line bg-surface/70 text-accent">
                      <Icon className="h-[1.1rem] w-[1.1rem]" />
                    </span>
                    <div>
                      <p className="text-sm font-bold leading-snug text-ink">
                        {point.title}
                      </p>
                      <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted sm:text-[0.8rem]">
                        {point.text}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <ContactForm />
        </div>
      </div>
    </section>
  );
}
