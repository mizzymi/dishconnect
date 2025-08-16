import React, { useState } from "react";
import s from "./Comments.module.css";
import btn from "../ui/Button.module.css";
import input from "../ui/Input.module.css";

type Props = {
  onSubmit: (text: string) => void;
  autoFocus?: boolean;
  placeholder?: string;
  disabled?: boolean;
};

const ReplyForm: React.FC<Props> = ({
  onSubmit,
  autoFocus,
  placeholder = "Escribe una respuesta…",
  disabled = false,
}) => {
  const [text, setText] = useState("");

  const submit = () => {
    const val = text.trim();
    if (!val) return;
    onSubmit(val);
    setText("");
  };

  return (
    <form
      className={s.replyForm}
      onSubmit={(e) => {
        e.preventDefault();
        if (!disabled) submit();
      }}
    >
      <textarea
        className={input.input}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={placeholder}
        autoFocus={autoFocus}
        rows={2}
        onKeyDown={(e) => {
          if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
            e.preventDefault();
            if (!disabled) submit();
          }
        }}
        disabled={disabled}
        aria-label={placeholder}
      />
      <button type="submit" className={`${btn.btn} ${btn.primary}`} disabled={disabled}>
        {disabled ? "Enviando…" : "Responder"}
      </button>
    </form>
  );
};

export default ReplyForm;
