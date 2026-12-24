import { connect, ConnectedProps } from "react-redux";
import { actions } from "@/redux/actions";

const mapDispatch = (dispatch: any) => ({
  onPauseSitePlayer: () => {
    dispatch(actions.player.player_set_playing({ is_playing: false }));
  },
});

export const connector = connect(null, mapDispatch);
export type ContainerProps = ConnectedProps<typeof connector>;
