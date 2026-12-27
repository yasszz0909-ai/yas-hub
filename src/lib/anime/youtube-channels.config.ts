/**
 * ID kanal YouTube resmi AnimeHub (terverifikasi dari kanal publik).
 * muse_id  = Muse Indonesia (@MuseIndonesia)
 * ani_one_id = Ani-One Indonesia (@AniOneID)
 */
export const YOUTUBE_CHANNELS = Object.freeze({
  muse_id: {
    channelId: "UCxxnxya_32jcKj4yN1_kD7A",
    handle: "@MuseIndonesia",
    label: "Muse Indonesia",
  },
  ani_one_id: {
    channelId: "UCUn0hEbVJc273anl_0ozDMQ",
    handle: "@AniOneID",
    label: "Ani-One Indonesia",
  },
});

export type OfficialYoutubeChannelId = keyof typeof YOUTUBE_CHANNELS;

export function isOfficialYoutubeChannel(id: string): id is OfficialYoutubeChannelId {
  return Object.prototype.hasOwnProperty.call(YOUTUBE_CHANNELS, id);
}
