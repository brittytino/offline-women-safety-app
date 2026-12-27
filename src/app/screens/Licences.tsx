import text from "@/data/licences.txt?raw";
import { Screen } from "../ui";

export const Licences = () => (
  <Screen title="Open source licences" back="#/app/settings">
    <p>SHE is built only from open source software. Thank you to everyone below.</p>
    <p>Map data © <a className="underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>, under the Open Database Licence. Tiles by OpenFreeMap, in the OpenMapTiles layout.</p>
    <pre className="panel whitespace-pre-wrap break-words font-sans text-sm">{text}</pre>
  </Screen>
);
