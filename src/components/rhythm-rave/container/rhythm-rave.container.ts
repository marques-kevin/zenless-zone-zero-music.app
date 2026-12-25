import { connect, ConnectedProps } from "react-redux";
import { actions } from "@/redux/actions";
import { SaveResultOutcome } from "@/redux/rhythm-rave/actions";
import { RootState } from "@/redux/store";
import { BestScores } from "../song-select";
import { GameResult } from "@/lib/rhythm-rave/types";
import { RhythmRaveEvents } from "@/types/analytics.type";

const mapState = (state: RootState) => ({
  user_id: state.auth.user?.id,
});

const mapDispatch = (dispatch: any) => ({
  onPauseSitePlayer: () => {
    dispatch(actions.player.player_set_playing({ is_playing: false }));
  },
  onAnnouncementSeen: () => {
    dispatch(actions.rhythm_rave.$rhythm_rave_mark_announcement_seen());
  },
  onFetchBestScores: (): Promise<BestScores> =>
    dispatch(actions.rhythm_rave.$rhythm_rave_fetch_best_scores()),
  onEvent: (event: RhythmRaveEvents) => {
    dispatch(actions.global.$analytics(event));
  },
  onSaveResult: (result: GameResult): Promise<SaveResultOutcome> =>
    dispatch(actions.rhythm_rave.$rhythm_rave_save_result(result)),
});

export const connector = connect(mapState, mapDispatch);
export type ContainerProps = ConnectedProps<typeof connector>;
