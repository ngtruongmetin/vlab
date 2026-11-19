import { ArrowRight } from "@phosphor-icons/react"
import { Link } from "react-router-dom"

type ModulePageProps = { title: string; description: string; next: string; nextLabel: string }
export function ModulePage({ title, description, next, nextLabel }: ModulePageProps) {
  return <section className="mx-auto max-w-5xl px-4 py-16 lg:px-8 lg:py-24"><p className="eyebrow">Đang xây dựng</p><h1 className="mt-4 text-4xl font-bold text-ink md:text-5xl">{title}</h1><p className="mt-5 max-w-2xl text-lg leading-8 text-slate-600">{description}</p><div className="mt-10 rounded-2xl border border-sky-100 bg-white px-6 py-5 text-slate-600 shadow-[0_12px_32px_rgba(18,104,179,0.08)]">Phân hệ này đã có route và khung trải nghiệm. Nội dung, dữ liệu và luồng thao tác sẽ được bổ sung theo từng feature.</div><Link className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-sky hover:text-ink" to={next}>{nextLabel} <ArrowRight size={18} /></Link></section>
}
