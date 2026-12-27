import { connect, ConnectedProps } from "react-redux";
import { actions } from "@/redux/actions";
import { RootState } from "@/redux/store";
import { MODAL_KEYS } from "@/constants/modal-keys";
import { NewsEntry } from "@/types/news.type";

const mapState = (state: RootState, props: { git_version: string; news?: NewsEntry[] }) => ({
  is_playing: state.player.is_playing,
  current_track: state.player.current_track,
  replay_mode: state.player.replay_mode,
  git_version: props.git_version,
  deployed_git_version: state.global.deployed_git_version,
  current_git_version: state.global.current_git_version,
  news: props.news || [],
});

const mapDispatch = (dispatch: any) => ({
  onClickHome: () => {
    dispatch(actions.player.$player_close_playlist_details_pane());
  },
  onSearch: () => {
    dispatch(actions.player.$player_open_search_modal());
  },
  onOpenNews: () => {
    dispatch(actions.modals.$open({ key: MODAL_KEYS["news"] }));
  },
  onReload: () => {
    dispatch(actions.global.$reload());
  },
});

export const connector = connect(mapState, mapDispatch);
export type ContainerProps = ConnectedProps<typeof connector>;
