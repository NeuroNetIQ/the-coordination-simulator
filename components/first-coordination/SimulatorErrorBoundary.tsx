"use client";

import React from "react";
import { StaticEducationalFallback } from "./StaticEducationalFallback";

type State = { hasError: boolean; error?: unknown };

export class SimulatorErrorBoundary extends React.Component<React.PropsWithChildren<{ onReset?: () => void }>, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(error: unknown): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: unknown) {
    console.error("First Coordination Simulator render failure", {
      message: error instanceof Error ? error.message : String(error),
    });
  }

  render() {
    if (this.state.hasError) {
      return <StaticEducationalFallback error={this.state.error} onReset={this.props.onReset} />;
    }

    return this.props.children;
  }
}
