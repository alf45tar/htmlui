import React from "react";
import Col from "react-bootstrap/esm/Col";
import Row from "react-bootstrap/esm/Row";
import { useNavigate, useLocation } from "react-router";
import { PolicyEditor } from "../components/policy-editor/PolicyEditor";
import { PageHeader } from "../components/PageHeader";
import { CLIEquivalent } from "../components/CLIEquivalent";
import { parseQuery } from "../utils/formatutils";
import { PolicyTypeName } from "../utils/policyutil";

export function Policy() {
  const navigate = useNavigate();
  const location = useLocation();

  const source = parseQuery(location.search);
  const { userName, host, path } = source;

  return (
    <>
      <PageHeader eyebrow="Policies" title={PolicyTypeName(source)} backButton />
      <PolicyEditor userName={userName} host={host} path={path} close={() => navigate(-1)} />
      <Row>
        <Col>&nbsp;</Col>
      </Row>
      <Row>
        <Col xs={12}>
          <CLIEquivalent command={`policy set "${userName}@${host}:${path}"`} />
        </Col>
      </Row>
    </>
  );
}
