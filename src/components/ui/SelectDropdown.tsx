import React, { useState, useEffect, useRef } from 'react';
import Icon from './Icon';

export default function SelectDropdown({
  id,
  value,
  onChange,
  options,
  placeholder = "Select a position",
  required: _required,
}: {
  id?: string;
  value?: string;
  onChange?: (val: any) => void;
  options?: string[];
  placeholder?: string;
  required?: boolean;
  [key: string]: any;
}) {
  const [open, setOpen] = useState(false);
  const [dropUp, setDropUp] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    function handleKeyDown(e) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const handleToggle = () => {
    if (!open && ref.current) {
      const rect = ref.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;
      setDropUp(spaceBelow < 320 && spaceAbove > spaceBelow);
    }
    setOpen((o) => !o);
  };

  return (
    <div className="select-dropdown" ref={ref}>
      <button
        type="button"
        id={id}
        className="select-dropdown-trigger"
        onClick={handleToggle}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span className={value ? "" : "select-dropdown-placeholder"}>{value || placeholder}</span>
        <Icon name="expand_more" className={`select-dropdown-chevron${open ? " open" : ""}`} />
      </button>

      {open && (
        <ul className={`select-dropdown-menu${dropUp ? " drop-up" : ""}`} role="listbox" aria-label={placeholder}>
          {options.map((opt) => (
            <li key={opt}>
              <button
                type="button"
                role="option"
                aria-selected={opt === value}
                className={`select-dropdown-option${opt === value ? " active" : ""}`}
                onClick={() => {
                  onChange(opt);
                  setOpen(false);
                }}
              >
                {opt}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
