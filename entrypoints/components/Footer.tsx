import {useState} from "react";
import {DISCORD_URL, copyDiagnostics} from "@/entrypoints/utils/problemReport.ts";

function Footer() {
    const [copied, setCopied] = useState(false);

    async function copy() {
        await copyDiagnostics();
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
    }

    return (
        <footer className="app-footer">
            <a href="https://github.com/BodhiBlark" target="_blank" rel="noopener noreferrer">GitHub</a>
            <a href={DISCORD_URL} target="_blank" rel="noopener noreferrer">Discord</a>
            <a href="#" onClick={(e) => { e.preventDefault(); void copy(); }}>{copied ? "Copiado!" : "Copiar diagnóstico"}</a>
        </footer>
    );
}

export default Footer;
