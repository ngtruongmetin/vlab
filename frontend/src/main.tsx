import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { BrowserRouter } from "react-router-dom"
import { MantineProvider } from "@mantine/core"
import App from "./App"
import { AuthProvider } from "./auth/AuthContext"
import "./styles/index.css"
import "@mantine/core/styles.css"
import "@mantine/tiptap/styles.css"

createRoot(document.getElementById("root")!).render(<StrictMode><MantineProvider><BrowserRouter><AuthProvider><App /></AuthProvider></BrowserRouter></MantineProvider></StrictMode>)
