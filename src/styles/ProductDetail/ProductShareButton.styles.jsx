import styled from "@emotion/styled";

export const Button = styled.button(({ theme }) => ({
  display: "grid",
  placeItems: "center",
  width: "2.5rem",
  height: "2.5rem",
  padding: 0,
  flexShrink: 0,
  border: `${theme.borderWidth.default} solid ${theme.colors.subtle}`,
  borderRadius: theme.radius.md,
  background: "rgba(253, 253, 253, 0.75)",
  color: theme.colors.textMain,
  cursor: "pointer",
  boxShadow: "0 2px 8px rgba(0, 0, 0, 0.08)",
  transition:
    "transform 0.15s ease, background 0.15s ease, box-shadow 0.15s ease",

  "&:hover": {
    transform: "scale(1.05)",
    background: "#FFF",
    boxShadow: "0 2px 10px rgba(0, 0, 0, 0.14)",
  },

  "&:active": {
    transform: "scale(0.95)",
  },

  "&:focus-visible": {
    outline: `2px solid ${theme.colors.emphasis}`,
    outlineOffset: "3px",
  },

  "@media (prefers-reduced-motion: reduce)": {
    transition: "none",
  },
}));
