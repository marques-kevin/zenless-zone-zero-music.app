import { connect, ConnectedProps } from "react-redux";
import { actions } from "@/redux/actions";
import { SaveResultOutcome } from "@/redux/rhythm-rave/actions";
import { GameResult } from "@/lib/rhythm-rave/types";

const mapDispatch = (dispatch: any) => ({
  onPauseSitePlayer: () => {
    dispatch(actions.player.player_set_playing({ is_playing: false }));
  },
  onSaveResult: (result: GameResult): Promise<SaveResultOutcome> =>
    dispatch(actions.rhythm_rave.$rhythm_rave_save_result(result)),
});

export const connector = connect(null, mapDispatch);
export type ContainerProps = ConnectedProps<typeof connector>;
