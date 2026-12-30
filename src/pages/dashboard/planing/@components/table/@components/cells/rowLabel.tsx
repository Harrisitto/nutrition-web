import { ALL_IDS, type Row } from "./@shared/data";
import WeekOffset from "./preset/@components/weekOffset";
import { rowLabelStyle, sectionHeaderBoxStyle } from "../../styles";

interface CellRowLabelProps {
  row: { original: Row };
}

const CellRowLabel = ({ row }: CellRowLabelProps) => {
  const { isFullWidth, label } = row.original;
  // El preset row funciona como cabecera visual (nombres de los días), así
  // que su celda de etiqueta comparte el mismo estilo que las cabeceras.
  const isPresetRow = row.original.getRowId() === ALL_IDS.INPUT_PRESET;
  const isHeaderRow = isFullWidth || isPresetRow;

  return (
    <div
      className={
        isHeaderRow
          ? `${sectionHeaderBoxStyle} bg-nutrition-green`
          : `${rowLabelStyle} items-start text-left`
      }
    >
      <span className="font-semibold">{isPresetRow ? <WeekOffset /> : label}</span>
    </div>
  );
};

export default CellRowLabel;
