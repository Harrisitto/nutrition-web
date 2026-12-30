import PresetPicker from "./presetSelectInput";
import CreatePresetEditor from "./createPresetEditor";
import type { CellEditorProps } from "../../@shared/data";
import { PRESET_VIEWS, type PresetCell } from "../data";

/** El editor de un día: la lista de preajustes o guardar el día como uno, según `view` */
const PresetDayEditor = ({ cell, view, onClose }: CellEditorProps<PresetCell>) =>
  view === PRESET_VIEWS.create ? (
    <CreatePresetEditor cell={cell} onClose={onClose} />
  ) : (
    <PresetPicker cell={cell} onClose={onClose} />
  );

export default PresetDayEditor;
