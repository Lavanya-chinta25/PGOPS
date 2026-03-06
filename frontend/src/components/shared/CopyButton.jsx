import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

export default function CopyButton({ text, label = 'Copy' }) {
    const [copied, setCopied] = useState(false);

    const handleCopy = async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <button onClick={handleCopy} className="copy-btn" title={`Copy ${label}`} aria-label={`Copy ${label}`}>
            {copied ? <><Check size={14} /> Copied!</> : <><Copy size={14} /> {label}</>}
        </button>
    );
}
