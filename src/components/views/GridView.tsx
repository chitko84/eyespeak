import React from "react";
import { GridMode } from "../modes/GridMode";
import { GazePoint } from "@/types";

interface GridViewProps {
  gazePoint: GazePoint | null;
  isBlinking?: boolean;
}

export function GridView({ gazePoint, isBlinking }: GridViewProps) {
  return (
    <div className="flex-1 h-full overflow-hidden">
      <GridMode gazePoint={gazePoint} isBlinking={isBlinking} />
    </div>
  );
}
