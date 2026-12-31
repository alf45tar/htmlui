import React from "react";
import PropTypes from "prop-types";
import { GoBackButton } from "./GoBackButton";

export function PageHeader({ eyebrow, title, backButton, actions }) {
  return (
    <header className="page-header">
      <div className="page-header-main">
        {backButton && <GoBackButton />}
        <div>
          {eyebrow && <p className="page-eyebrow">{eyebrow}</p>}
          <h1 className="page-header-title">{title}</h1>
        </div>
      </div>
      {actions && <div className="page-header-actions">{actions}</div>}
    </header>
  );
}

PageHeader.propTypes = {
  eyebrow: PropTypes.string,
  title: PropTypes.node.isRequired,
  backButton: PropTypes.bool,
  actions: PropTypes.node,
};
