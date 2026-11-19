import { Link } from "react-router-dom"
export function NotFoundPage() { return <section className="page-status"><div><p className="eyebrow">404</p><h1 className="mt-3 text-3xl font-bold">Trang này chưa tồn tại</h1><Link className="mt-5 inline-block text-sky" to="/">Về trang chủ</Link></div></section> }
