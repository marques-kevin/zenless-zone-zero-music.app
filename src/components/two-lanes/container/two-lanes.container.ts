import { connect, ConnectedProps } from "react-redux";
import { actions } from "@/redux/actions";
import { TwoLanesEvents } from "@/types/analytics.type";

const mapDispatch = (dispatch: any) => ({
  onPauseSitePlayer: () => {
    dispatch(actions.player.player_set_playing({ is_playing: false }));
  },
  onEvent: (event: TwoLanesEvents) => {
    dispatch(actions.global.$analytics(event));
  },
});

export const connector = connect(null, mapDispatch);
export type ContainerProps = ConnectedProps<typeof connector>;
