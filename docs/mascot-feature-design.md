# Mascot Feature Design Document - Yas-Hub (Enhanced)

## Current State Summary

Sistem mascot sudah terimplementasi dengan:
- **3 Karakter**: Kanna (anime-girl), Ren (anime-boy), Chibi-YH
- **Physics Engine**: Spring dragging, throw momentum, wall collision, shake detection
- **Animation State Machine**: 12 state animasi, weighted random transitions, mood/activity-level aware
- **UI**: Speech bubble, settings panel, context menu, PNGTuber-style cursor following
- **Persistence**: localStorage (v3 key)
- **Interactions**: Click, double-click, drag, hover proximity, keyboard shortcuts (Alt+H, Alt+C)

**Keterbatasan saat ini:**
- Setiap karakter hanya 1 SVG statis (expressions cuma duplikat SVG yang sama)
- Dialog terbatas: 10 general messages + 7 click messages
- Tidak ada voice/sound effects
- Animasi cuma CSS class toggle (idle/talk/hop/spin/wiggle/squash/float-up) - tidak ada frame-by-frame
- Tidak ada lip-sync, blink, breathing micro-movements

---

## Enhanced Requirements

### 1. Dialog System Expansion
### 2. Voice/Sound Effects System
### 3. Multi-Frame Animation per Character (Live2D-lite)
### 4. Micro-Animations (blink, breathe, lip-sync, head tilt)

---

## 1. Dialog System Expansion

### 1.1 Dialog Architecture

```typescript
interface DialogEntry {
  id: string;
  category: DialogCategory;
  text: string;
  mood: MascotMood;
  animation?: AnimationStateType;    // forced animation during speech
  particle?: string;                  // emoji particle
  sound?: SoundEffectId;              // voice effect
  conditions?: DialogCondition[];     // when this dialog can trigger
  weight: number;                     // selection weight
  cooldown?: number;                  // ms before can repeat
  characterSpecific?: string[];       // character IDs, empty = all
}

type DialogCategory =
  | 'greeting'           // app start, first visit
  | 'idle_chatter'       // random periodic
  | 'page_context'       // specific page (explore, watch, library, settings)
  | 'time_context'       // morning, afternoon, evening, night
  | 'progress'           // watch progress milestones
  | 'achievement'        // unlock, streak, completion
  | 'system'             // loading, error, offline, update
  | 'interaction_click'  // click/tap
  | 'interaction_drag'   // drag start, throw, drop
  | 'interaction_hover'  // cursor near
  | 'interaction_idle'   // user AFK
  | 'notification'       // new episode, message, update
  | 'seasonal'           // holiday, event
  | 'tip'                // feature discovery
  | 'reaction_positive'  // user likes something
  | 'reaction_negative'  // error, fail
  | 'farewell'           // tab close, logout
  | 'easter_egg';        // hidden triggers

interface DialogCondition {
  type: 'page' | 'time' | 'streak' | 'progress' | 'flag' | 'random';
  operator: 'eq' | 'neq' | 'gt' | 'lt' | 'gte' | 'lte' | 'in' | 'contains';
  key: string;
  value: any;
}
```

### 1.2 Dialog Database (Target: 300+ entries)

#### Greeting (15+)
| ID | Text | Mood | Condition | Weight |
|----|------|------|-----------|--------|
| greet_01 | "Selamat datang di Yas-Hub!" | happy | first_visit | 10 |
| greet_02 | "Halo lagi! Apa kabar?" | happy | returning_user | 8 |
| greet_03 | "Oh, kamu kembali! Senang banget~" | excited | streak_gt_1 | 6 |
| greet_04 | "Yahallo~ Siap nonton apa hari ini?" | happy | - | 5 |
| greet_05 | "Welcome back, Commander." | neutral | character=ren | 4 |
| greet_06 | "Nyaa~! Herring ada di mana?" | excited | character=kanna | 4 |
| greet_07 | "Hebat, kamu hadir lagi!" | happy | streak_gt_7 | 3 |
| greet_08 | "Hari ini cuacanya bagus buat marathon anime." | neutral | morning | 3 |
| greet_09 | "Malam sudah larut, tapi aku tetap temenin." | sleepy | night | 3 |
| greet_10 | "Ada yang baru di library, cek yuk!" | excited | has_new_content | 4 |
| greet_11 | "Kamu kelihatan lelah. Istirahat dulu ya." | shy | long_session | 3 |
| greet_12 | "Siap-siap, hari ini penuh petualangan!" | excited | - | 3 |
| greet_13 | "Aku menunggumu. Lama banget~" | loving | absent_gt_3_days | 2 |
| greet_14 | "Yas-Hub siap melayani. Apa perintahmu?" | thinking | - | 2 |
| greet_15 | "Ehehe, ketemu lagi nih!" | happy | - | 5 |

#### Page Context: Explore (20+)
| ID | Text | Mood | Condition | Weight |
|----|------|------|-----------|--------|
| explore_01 | "Mau cari anime apa? Genre apa favoritmu?" | thinking | - | 6 |
| explore_02 | "Coba filter 'Trending' buat yang lagi hits." | helpful | - | 5 |
| explore_03 | "Seasonal anime sekarang: {current_season}." | neutral | has_seasonal | 4 |
| explore_04 | "Aku rekomendasi {genre} buatmu." | happy | user_pref_genre | 4 |
| explore_05 | "Scroll kebawah, masih banyak yang belum dilihat." | playful | scrolled_50pct | 3 |
| explore_06 | "Genre {genre} lagi naik daun nih." | excited | trending_genre | 3 |
| explore_07 | "Coba pencarian dengan tag 'Underrated'." | thinking | - | 3 |
| explore_08 | "Anime lama kadang lebih bagus dari yang baru." | neutral | - | 2 |
| explore_09 | "Filter 'Completed' kalo mau langsung selesai." | helpful | - | 3 |
| explore_10 | "Rating di atas 8.5 biasanya aman." | thinking | - | 3 |
| explore_11 | "Jangan lupa cek studio animasinya juga." | neutral | - | 2 |
| explore_12 | "Moodnya {mood}? Aku carikan yang cocok." | happy | user_mood_set | 4 |
| explore_13 | "Random pick? Tekan tombol dadu di pojok." | playful | - | 3 |
| explore_14 | "Kamu sudah {count} anime di plan to watch." | surprised | ptw_gt_20 | 2 |
| explore_15 | "Coba anime dari tahun {year}, banyak klasiknya." | nostalgic | - | 2 |
| explore_16 | "Seasonal chart ada di menu kalo mau lengkap." | helpful | - | 3 |
| explore_17 | "Genre isekai lagi banyak, tapi ada yang bagus kok." | thinking | - | 2 |
| explore_18 | "Slice of life buat santai, action buat adrenaline." | neutral | - | 3 |
| explore_19 | "Kamu suka sub atau dub?" | curious | - | 2 |
| explore_20 | "Eksplorasi tanpa tujuan kadang nemu harta karun." | happy | idle_gt_30s | 2 |

#### Page Context: Watch (25+)
| ID | Text | Mood | Condition | Weight |
|----|------|------|-----------|--------|
| watch_01 | "Enak nontonnya~" | happy | progress_25 | 5 |
| watch_02 | "Ceritanya mulai seru nih!" | excited | progress_50 | 5 |
| watch_03 | "Wah, cliffhanger! Lanjut episode berikutnya?" | excited | episode_end | 6 |
| watch_04 | "Jangan lupa istirahat mata ya, 20-20-20 rule." | caring | watch_time_gt_1h | 4 |
| watch_05 | "Opening ini bagus, skip sayang." | happy | at_opening | 3 |
| watch_06 | "Ending theme-nya enak didenger." | neutral | at_ending | 3 |
| watch_07 | "Karakter {char_name} lucu banget." | happy | char_on_screen | 3 |
| watch_08 | "Plot twist! Aku nggak duuga." | surprised | key_moment | 4 |
| watch_09 | "Animasi episode ini bagus banget." | impressed | high_quality_ep | 3 |
| watch_10 | "Binge-watch mode: ON. Semangat!" | excited | multi_ep_session | 4 |
| watch_11 | "Sudah {ep_num} episode, mantap!" | proud | ep_milestone | 3 |
| watch_12 | "Kalo capek, pause dulu ya. Aku nunggu." | shy | idle_gt_5m | 3 |
| watch_13 | "Subtitle kecepatan 1.25x biar cepet selesai." | helpful | - | 2 |
| watch_14 | "Kualitas 1080p/4K tersedia kalo koneksi kuat." | neutral | - | 2 |
| watch_15 | "Next episode auto-play dalam 10 detik..." | neutral | auto_play_enabled | 3 |
| watch_16 | "Scene ini iconic banget, screenshot yuk." | excited | iconic_scene | 3 |
| watch_17 | "OST scene ini bikin merinding." | loving | ost_playing | 3 |
| watch_18 | "Filler episode... boleh di-skip sih." | thinking | is_filler | 2 |
| watch_19 | "Final episode! Siap-siap emosional." | nervous | last_episode | 5 |
| watch_20 | "Anime selesai! Rating berapa buatnya?" | happy | completed | 6 |
| watch_21 | "Mau review? Aku bantu tulis." | helpful | just_completed | 2 |
| watch_22 | "Lanjut anime lain apa?" | curious | post_completion | 3 |
| watch_23 | "Buffering... sabar ya, koneksi lagi lambat." | worried | buffering | 3 |
| watch_24 | "Error streaming? Coba server lain." | thinking | stream_error | 3 |
| watch_25 | "Picture-in-picture buat sambil main lain." | helpful | pip_available | 2 |

#### Time Context (20+)
| ID | Text | Mood | Condition | Weight |
|----|------|------|-----------|--------|
| time_morning_01 | "Ohayou~ Pagi ini nonton apa?" | happy | 5-10am | 6 |
| time_morning_02 | "Pagi-pagi sudah semangat nonton, keren!" | excited | 5-9am | 4 |
| time_morning_03 | "Kopi dulu? Atau langsung anime?" | curious | 6-10am | 3 |
| time_afternoon_01 | "Siang ini cuacanya bagus buat marathon." | neutral | 11am-3pm | 4 |
| time_afternoon_02 | "Lunch break nonton 1 episode bisa kan?" | playful | 12-1pm | 4 |
| time_afternoon_03 | "Produktivitas turun? Nonton anime biar refresh." | thinking | 2-4pm | 3 |
| time_evening_01 | "Sore-sore enaknya nonton slice of life." | happy | 4-6pm | 5 |
| time_evening_02 | "Pulang kerja/sekolah? Istirahat dulu sama anime." | caring | 5-7pm | 5 |
| time_evening_03 | "Golden hour nonton anime dimulai." | excited | 6-8pm | 4 |
| time_night_01 | "Malam sudah larut, tapi nggak mau tidur kan?" | playful | 10pm-12am | 5 |
| time_night_02 | "Night owl mode activated." | excited | 11pm-2am | 4 |
| time_night_03 | "Sudah jam {hour}, besok kerja/sekolah ya." | worried | 12-3am | 4 |
| time_night_04 | "Aku nemenin sampai kau tidur." | loving | 1-4am | 3 |
| time_night_05 | "Kamu night owl ya? Aku juga~" | happy | frequent_late_night | 3 |
| time_late_01 | "Subuh sudah... tidur dong sayang." | sleepy | 4-6am | 5 |
| time_late_02 | "Mata aku mulai mengantuk... *yawn*" | sleepy | 3-5am | 3 |
| time_weekend_01 | "Weekend! Marathon anime yuk!" | excited | saturday | 6 |
| time_weekend_02 | "Minggu santai, nonton sambil makan snack." | happy | sunday | 5 |
| time_weekend_03 | "Akhir pekan tanpa anime rasanya hampa." | thinking | weekend | 3 |
| time_holiday_01 | "Hari libur nasional! Marathon special." | excited | holiday | 5 |

#### Interaction: Click (30+)
| ID | Text | Mood | Animation | Particle | Weight |
|----|------|------|-----------|----------|--------|
| click_01 | "Ehehe~" | happy | wiggle | 💗 | 8 |
| click_02 | "Ada apa?" | curious | hop | ✨ | 7 |
| click_03 | "Jangan dicolek-colek ya~" | shy | squash | 😳 | 6 |
| click_04 | "Aku di sini!" | happy | wave | 👋 | 6 |
| click_05 | "Mau main apa?" | excited | dance | 🎮 | 5 |
| click_06 | "Hai hai~" | happy | wave | 🌸 | 5 |
| click_07 | "Kanna siap menemani!" | excited | jump | ⭐ | 5 |
| click_08 | "Itu perutku, jangan ditekan!" | pout | squash | 💢 | 4 |
| click_09 | "Ketawa aku tidak lucu!" | angry | pout | 😤 | 3 |
| click_10 | "Hentai! *menutup mata*" | shy | shy | 🙈 | 3 |
| click_11 | "B-baka! Mana mau disentuh sembarangan." | shy | hop | 💦 | 3 |
| click_12 | "Nyaa~ ♡" | loving | wiggle | 💕 | 4 |
| click_13 | "Colek lagi, aku pukul ya!" | angry | punch | 👊 | 2 |
| click_14 | "Hehe, lucu kan reaksiku?" | happy | dance | 😄 | 3 |
| click_15 | "Aku bukan mainan!" | pout | squash | 🧸 | 3 |
| click_16 | "*giggle* Kenapa kok lucu?" | happy | wiggle | 😊 | 4 |
| click_17 | "Sentuh rambutku, halus kan?" | proud | hair_flip | ✨ | 2 |
| click_18 | "Klik klik klik, jari kamu sakit nggak?" | caring | think | 🤔 | 2 |
| click_19 | "Aku ingat, kamu suka colekin aku." | loving | wink | 😉 | 3 |
| click_20 | "Yamete~!" | shy | squash | 🙅 | 3 |
| click_21 | "Doki doki..." | loving | heart_beat | 💓 | 2 |
| click_22 | "Aku bisa jadi tombol anti-stres kamu." | helpful | stretch | 🧘 | 2 |
| click_23 | "Kamu klik aku {count} kali hari ini." | surprised | think | 📊 | 1 |
| click_24 | "Cukup! Aku pergi sebentar." | angry | float_up | 👋 | 1 |
| click_25 | "..." | silent | sleep | 💤 | 1 |
| click_26 | "Mau aku nyanyiin opening?" | excited | dance | 🎵 | 2 |
| click_27 | "Poke poke~ Balasin donk." | playful | hop | 👉 | 3 |
| click_28 | "Aku merasa... dipilih." | happy | sparkle | ✨ | 2 |
| click_29 | "Kamu collector mascot ya? Klik terus." | thinking | - | 📦 | 1 |
| click_30 | "Secret unlocked: {secret_name}!" | excited | spin | 🔓 | 1 |

#### Interaction: Drag/Throw (15+)
| ID | Text | Mood | Animation | Condition | Weight |
|----|------|------|-----------|-----------|--------|
| drag_01 | "Wah! Ke mana dibawa?" | surprised | - | drag_start | 6 |
| drag_02 | "Hei, lembutan dong!" | shy | squash | drag_move | 4 |
| drag_03 | "Aku nggak berat kok~" | happy | - | drag_move | 3 |
| drag_04 | "Waaaah~ Terbang!" | excited | spin | throw_fast | 5 |
| drag_05 | "Mendarat dengan manis~" | happy | hop | drop_gentle | 4 |
| drag_06 | "Aduh, bentur dinding." | pout | squash | wall_hit | 3 |
| drag_07 | "Jangan dilempar lempar ya..." | sad | - | throw_hard | 3 |
| drag_08 | "Whee! Roller coaster~" | excited | dance | throw_spin | 3 |
| drag_09 | "Putar putar pusing aku..." | dizzy | spin | drag_circular | 2 |
| drag_10 | "Turunin aku, takut tinggian." | scared | shake | drag_high | 2 |
| drag_11 | "Kamu kuat banget ya." | impressed | - | drag_long | 2 |
| drag_12 | "Lepas! Lepas! *kejepit*" | scared | squash | drag_trap | 2 |
| drag_13 | "Jalan jalan santai aja yuk." | neutral | walk | drag_slow | 3 |
| drag_14 | "Ini pengalaman baru buat aku." | curious | - | first_drag | 4 |
| drag_15 | "Oke, aku diam di sini aja." | neutral | idle | drop_idle | 3 |

#### System: Loading/Error/Offline (15+)
| ID | Text | Mood | Animation | Condition | Weight |
|----|------|------|-----------|-----------|--------|
| sys_loading_01 | "Loading... sabar ya~" | thinking | think | loading | 6 |
| sys_loading_02 | "Mengambil data dari server..." | neutral | - | loading | 4 |
| sys_loading_03 | "Hampir selesai... *tap tap kaki*" | impatient | tap_foot | loading_gt_5s | 3 |
| sys_loading_04 | "Koneksi agak lambat, ya?" | worried | think | slow_network | 4 |
| sys_error_01 | "Ups, ada error. Coba refresh?" | worried | think | error | 5 |
| sys_error_02 | "Server mungkin lagi maintenance." | thinking | - | server_error | 3 |
| sys_error_03 | "Aku juga bingung error apa ini." | confused | pout | unknown_error | 2 |
| sys_offline_01 | "Koneksi putus! Mode offline..." | sad | sleep | offline | 5 |
| sys_offline_02 | "Data tersimpan lokal, lanjut nanti." | helpful | - | offline_cached | 3 |
| sys_offline_03 | "Tanpa internet aku juga sedih." | shy | shy | offline | 2 |
| sys_update_01 | "Ada update baru! Fitur keren nanti." | excited | jump | update_available | 4 |
| sys_update_02 | "Versi baru siap, reload yuk." | happy | wave | update_ready | 3 |
| sys_perf_01 | "Device agak panas? Kurangi kualitas." | caring | - | high_temp | 2 |
| sys_perf_02 | "FPS drop... matikan partikel ya." | helpful | - | low_fps | 2 |
| sys_perf_03 | "Mode hemat baterai aktif." | neutral | - | battery_saver | 2 |

#### Achievement/Progress (20+)
| ID | Text | Mood | Animation | Particle | Condition | Weight |
|----|------|------|-----------|----------|-----------|--------|
| ach_01 | "First anime completed! 🎉" | excited | jump | 🎉 | first_completion | 10 |
| ach_02 | "10 anime selesai! Kolektor level 1." | proud | dance | 🏆 | completion_10 | 8 |
| ach_03 | "50 anime! Kamu otaku sejati." | impressed | spin | ✨ | completion_50 | 6 |
| ach_04 | "100 anime! Hall of Fame." | amazed | float_up | 🌟 | completion_100 | 5 |
| ach_05 | "Streak 3 hari! Konsisten banget." | happy | hop | 🔥 | streak_3 | 6 |
| ach_06 | "Streak 7 hari! Seminggu penuh." | excited | dance | 🔥🔥 | streak_7 | 5 |
| ach_07 | "Streak 30 hari! Bulanan!" | amazed | spin | 🔥🔥🔥 | streak_30 | 4 |
| ach_08 | "First 10/10 rating! Perfect taste." | loving | heart_beat | 💯 | first_perfect_rating | 5 |
| ach_09 | "Explored 20 genres." | thinking | think | 🎭 | genre_20 | 4 |
| ach_10 | "Watched 100 episodes total." | proud | jump | 📺 | ep_100 | 4 |
| ach_11 | "Watched 1000 episodes... wow." | amazed | float_up | 📺📺 | ep_1000 | 3 |
| ach_12 | "Completed a long runner (50+ eps)." | impressed | salute | 🏃 | long_runner | 4 |
| ach_13 | "Watched anime from 1980s." | nostalgic | think | 📼 | vintage_1980s | 3 |
| ach_14 | "Watched anime from 2024." | excited | wave | 🆕 | current_season | 3 |
| ach_15 | "All genres tried at least once." | amazed | spin | 🌈 | all_genres | 2 |
| ach_16 | "Night owl: 50 episodes past midnight." | sleepy | sleep | 🦉 | night_ep_50 | 3 |
| ach_17 | "Speed watcher: 10 eps in 1 day." | excited | dash | ⚡ | speed_10 | 3 |
| ach_18 | "Collector: 100 in Plan to Watch." | thinking | - | 📋 | ptw_100 | 2 |
| ach_19 | "Social: Shared 10 anime." | happy | wave | 🔗 | shares_10 | 2 |
| ach_20 | "Customization: Changed 5 outfits." | proud | pose | 👗 | outfits_5 | 2 |

#### Tips/Feature Discovery (15+)
| ID | Text | Mood | Animation | Condition | Weight |
|----|------|------|-----------|-----------|--------|
| tip_01 | "Tahukah? Bisa drag aku ke mana aja." | helpful | hop | first_drag | 5 |
| tip_02 | "Klik kanan aku buat pengaturan." | helpful | think | first_right_click | 5 |
| tip_03 | "Alt+H buat sembunyi/munculkan aku." | neutral | - | - | 3 |
| tip_04 | "Alt+C buat buka menu cepat." | neutral | - | - | 3 |
| tip_05 | "Bisa ganti karakter di settings~" | happy | wink | - | 4 |
| tip_06 | "Opacity aku bisa diatur, biar nggak ganggu." | helpful | - | - | 3 |
| tip_07 | "Quiet mode buat nonton tenang." | sleepy | sleep | - | 3 |
| tip_08 | "Activity level 'high' = aku lebih hiper." | excited | dance | - | 3 |
| tip_09 | "Aku bisa ngomongin anime yang kamu tonton." | thinking | - | watching | 4 |
| tip_10 | "Coba deketin kursor ke aku." | curious | hop | hover_first | 4 |
| tip_11 | "Double click buat spin spesial!" | excited | spin | - | 3 |
| tip_12 | "Aku ingat posisi terakhir kamu taruh aku." | smart | - | position_changed | 3 |
| tip_13 | "Speech bubble bisa diklik buat cepet hilang." | neutral | - | - | 2 |
| tip_14 | "Mini-games coming soon... stay tuned!" | excited | wink | - | 2 |
| tip_15 | "Feedback? Laporkan di menu settings." | helpful | - | - | 2 |

#### Seasonal/Event (20+)
| ID | Text | Mood | Animation | Particle | Condition | Weight |
|----|------|------|-----------|----------|-----------|--------|
| evt_newyear_01 | "Akemashite omedetou! Tahun baru!" | excited | jump | 🎍 | jan_1 | 10 |
| evt_newyear_02 | "Resolusi tahun ini: nonton lebih banyak anime." | determined | pose | 📝 | jan_1-7 | 5 |
| evt_valentine_01 | "Happy Valentine! Coklat buatku?" | loving | heart_beat | 🍫 | feb_14 | 10 |
| evt_valentine_02 | "Aku bikin coklat homemade~" | shy | shy | 🍫 | feb_10-14 | 5 |
| evt_white_01 | "White Day! Balasan coklatnya~" | happy | wave | 🍬 | mar_14 | 5 |
| evt_april_01 | "April Fools! Aku jadi... manusia?" | playful | transform | 🤥 | apr_1 | 8 |
| evt_summer_01 | "Musim panas! Beach episode time." | excited | dance | 🏖️ | jun-aug | 5 |
| evt_summer_02 | "Natsumatsuri! Festival musim panas." | happy | dance | 🎆 | jul-aug | 4 |
| evt_obon_01 | "Obon... nenek moyang pulang." | nostalgic | pray | 🏮 | aug_13-15 | 3 |
| evt_halloween_01 | "Trick or treat! Aku kostum apa ya?" | playful | transform | 🎃 | oct_31 | 8 |
| evt_halloween_02 | "Halloween special: horror anime marathon." | scared | shake | 👻 | oct_25-31 | 5 |
| evt_christmas_01 | "Merry Christmas! 🎄 Kado buatku?" | excited | jump | 🎁 | dec_25 | 10 |
| evt_christmas_02 | "White Christmas~ Salju turun di layar." | happy | dance | ❄️ | dec_20-25 | 5 |
| evt_nye_01 | "New Year Eve! Countdown bareng aku." | excited | countdown | 🎊 | dec_31 | 8 |
| evt_anime_day_01 | "Anime Day! (15 April) Nonton yang favorit." | happy | wave | 📺 | apr_15 | 5 |
| evt_tanabata_01 | "Tanabata~ Wish upon a star." | wishing | pray | ⭐ | jul_7 | 4 |
| evt_setsubun_01 | "Setsubun! Oni wa soto, fuku wa uchi!" | playful | throw | 👹 | feb_3 | 4 |
| evt_gw_01 | "Golden Week! 9 hari libur anime!" | excited | dance | 🎌 | apr_29-may_5 | 6 |
| evt_silver_01 | "Silver Week! Main-main yuk." | happy | hop | 🍂 | sep | 4 |
| evt_birthday_01 | "Happy Birthday! 🎂 Ulang tahun ke-{age}?" | excited | jump | 🎂 | user_birthday | 10 |

#### Easter Eggs (10+)
| ID | Text | Mood | Animation | Trigger | Weight |
|----|------|------|-----------|---------|--------|
| egg_01 | "Konichiwa! *sparkle*" | excited | sparkle | click_50_times | 1 |
| egg_02 | "Senpai~ *notice me*" | loving | wink | type_senpai_in_search | 1 |
| egg_03 | "Omae wa mou... shindeiru." | cool | pose | click_konami_code | 1 |
| egg_04 | "Nani?! Impossible!" | surprised | jump | type_nani | 1 |
| egg_05 | "Yare yare daze..." | bored | stretch | type_yare_yare | 1 |
| egg_06 | "It's over 9000!!" | excited | power_up | type_over_9000 | 1 |
| egg_07 | "Get in the robot!" | determined | pose | type_eva | 1 |
| egg_08 | "Believe in the me that believes in you!" | inspired | float_up | type_gurren | 1 |
| egg_09 | "I am the bone of my sword..." | dramatic | pose | type_ubw | 1 |
| egg_10 | "People die when they are killed." | deadpan | - | type_fate | 1 |

### 1.3 Dialog Selection Algorithm

```typescript
class DialogEngine {
  private dialogs: DialogEntry[] = [];
  private history: DialogHistoryEntry[] = [];
  private cooldowns: Map<string, number> = new Map();

  select(context: DialogContext): DialogEntry | null {
    const now = Date.now();
    
    // Filter eligible dialogs
    const eligible = this.dialogs.filter(d => {
      if (d.characterSpecific?.length && !d.characterSpecific.includes(context.characterId)) return false;
      if (this.cooldowns.get(d.id) > now) return false;
      if (!this.checkConditions(d.conditions, context)) return false;
      if (this.wasRecentlyUsed(d.id, context)) return false;
      return true;
    });

    if (eligible.length === 0) return null;

    // Weighted random with context boost
    const weighted = eligible.map(d => ({
      dialog: d,
      weight: this.calculateWeight(d, context)
    }));

    return this.weightedRandom(weighted).dialog;
  }

  private calculateWeight(d: DialogEntry, ctx: DialogContext): number {
    let w = d.weight;
    
    // Boost for exact context match
    if (d.category === ctx.triggerCategory) w *= 2;
    
    // Boost for mood match
    if (d.mood === ctx.currentMood) w *= 1.5;
    
    // Penalize recently used
    const recent = this.history.filter(h => h.id === d.id && now - h.time < 60000).length;
    w *= Math.max(0.1, 1 - recent * 0.3);
    
    return w;
  }
}
```

---

## 2. Voice/Sound Effects System

### 2.1 Sound Architecture

```typescript
interface SoundEffect {
  id: string;
  category: SoundCategory;
  urls: Record<'webm' | 'ogg' | 'mp3', string>; // multi-format
  volume: number;           // 0-1
  pitch: number;            // 0.5-2.0 (variation)
  variations: number;       // number of variants (e.g., click_01, click_02...)
  spatial?: boolean;        // panning based on mascot position
  ducking?: boolean;        // lower other audio
}

type SoundCategory =
  | 'voice'           // character vocalizations
  | 'sfx'             // UI sounds (pop, bounce, whoosh)
  | 'ambient'         // background (breathing, humming)
  | 'reaction'        // emotional reactions
  | 'mini_game';      // game sounds

interface VoicePack {
  characterId: string;
  language: 'id' | 'jp' | 'en';
  sounds: {
    // Vocalizations (non-verbal)
    greet: SoundEffect[];           // "Yahallo~", "Ohayou~"
    laugh: SoundEffect[];           // "Ehehe", "Ahaha"
    giggle: SoundEffect[];          // Soft laugh
    sigh: SoundEffect[];            // "Haa~", "Fiuh~"
    gasp: SoundEffect[];            // "Eh?!", "Wah!"
    hum: SoundEffect[];             // "Hmm~", "Nn~"
    yawn: SoundEffect[];            // "Fuaa~"
    sleep_mumble: SoundEffect[];    // "Zzz... herring..."
    
    // Reaction vocals
    happy: SoundEffect[];           // "Yatta!", "Ureshii~"
    excited: SoundEffect[];         // "Sugoi!", "Waku waku!"
    surprised: SoundEffect[];       // "Eeh?!", "Maji?!"
    shy: SoundEffect[];             // "Ano...", "Hazukashii~"
    angry: SoundEffect[];           // "Baka!", "Mou~!"
    sad: SoundEffect[];             // "Kanashii...", "T_T"
    loving: SoundEffect[];          // "Daisuki~", "Aishiteru"
    worried: SoundEffect[];         // "Daijoubu?", "Shinpai..."
    thinking: SoundEffect[];        // "Nn~", "Eeto..."
    confused: SoundEffect[];        // "Nani?", "Huh?"
    
    // Interaction vocals
    click_soft: SoundEffect[];      // "Nn?", "Hai?"
    click_playful: SoundEffect[];   // "Kora~", "Yamete~"
    click_annoyed: SoundEffect[];   // "Mou!", "Yamero~"
    drag_start: SoundEffect[];      // "Wah!", "Hoi!"
    drag_move: SoundEffect[];       // "Whee~", "Kuru kuru~"
    throw_fast: SoundEffect[];      // "Waaaa~!", "Bye bye~"
    drop_soft: SoundEffect[];       // "Itai...", "Ouch~"
    wall_hit: SoundEffect[];        // "Ite te...", "Kabe..."
    poke: SoundEffect[];            // "Poke~", "Chu~"
    
    // Verbal phrases (short)
    phrases: {
      welcome: SoundEffect[];
      goodbye: SoundEffect[];
      good_job: SoundEffect[];
      dont_worry: SoundEffect[];
      wait_up: SoundEffect[];
      look_here: SoundEffect[];
      follow_me: SoundEffect[];
      secret: SoundEffect[];
    };
  };
}
```

### 2.2 Sound Manager

```typescript
class MascotSoundManager {
  private audioContext: AudioContext | null = null;
  private buffers: Map<string, AudioBuffer> = new Map();
  private voicePack: VoicePack | null = null;
  private masterVolume = 0.7;
  private enabled = true;
  private spatialPanner: PannerNode | null = null;

  async loadVoicePack(pack: VoicePack): Promise<void> {
    this.voicePack = pack;
    // Preload high-priority sounds
    const priority = ['greet', 'click_soft', 'laugh', 'happy', 'excited'];
    await this.preloadCategories(priority);
  }

  play(category: keyof VoicePack['sounds'], options?: PlayOptions): void {
    if (!this.enabled || !this.voicePack) return;
    
    const sounds = this.voicePack.sounds[category];
    if (!sounds?.length) return;

    const sound = this.pickVariation(sounds);
    const buffer = await this.getBuffer(sound);
    if (!buffer) return;

    const source = this.audioContext!.createBufferSource();
    source.buffer = buffer;
    
    // Pitch variation
    source.detune.value = (Math.random() - 0.5) * 200; // ±100 cents
    
    // Gain
    const gain = this.audioContext!.createGain();
    gain.gain.value = sound.volume * this.masterVolume;
    
    // Spatial audio (optional)
    if (sound.spatial && this.spatialPanner) {
      source.connect(this.spatialPanner).connect(gain).connect(this.audioContext!.destination);
    } else {
      source.connect(gain).connect(this.audioContext!.destination);
    }
    
    source.start(0);
  }

  updatePosition(x: number, y: number): void {
    if (this.spatialPanner) {
      const normX = (x / window.innerWidth) * 2 - 1; // -1 to 1
      const normY = -(y / window.innerHeight) * 2 + 1;
      this.spatialPanner.positionX.setValueAtTime(normX, this.audioContext!.currentTime);
      this.spatialPanner.positionY.setValueAtTime(normY, this.audioContext!.currentTime);
    }
  }

  setMasterVolume(vol: number): void { this.masterVolume = Math.clamp(vol, 0, 1); }
  setEnabled(enabled: boolean): void { this.enabled = enabled; }
}
```

### 2.3 Sound Asset Plan (Per Character)

| Category | Variants | Duration | Format | Est. Size |
|----------|----------|----------|--------|-----------|
| Vocalizations (12 types × 3 var) | 36 | 0.3-1.0s | WebM/Opus | ~500KB |
| Reaction vocals (11 types × 2 var) | 22 | 0.5-1.5s | WebM/Opus | ~400KB |
| Interaction vocals (10 types × 2 var) | 20 | 0.3-1.0s | WebM/Opus | ~350KB |
| Phrases (8 types × 2 var) | 16 | 1.0-2.0s | WebM/Opus | ~400KB |
| SFX (bounce, pop, whoosh, etc.) | 15 | 0.1-0.5s | WebM/Opus | ~200KB |
| **Total per character** | **~109** | | | **~1.8MB** |
| **3 characters** | | | | **~5.5MB** |

**Optimization**: Lazy-load by category, only load current character's pack, compress with Opus @ 64kbps.

---

## 3. Multi-Frame Animation System (Live2D-lite)

### 3.1 Character Layer Structure

```typescript
interface CharacterLayer {
  id: string;
  name: string;
  type: LayerType;
  zIndex: number;
  // SVG per frame
  frames: Record<string, string>;           // state -> SVG string
  // Or frame sequence for animated loops
  frameSequence?: FrameSequence;
  // Transform anchors (for physics)
  anchor?: { x: number; y: number };        // 0-1 relative to viewBox
  // Physics properties
  physics?: LayerPhysics;
  // Masking/clipping
  clipPath?: string;
  // Blend mode
  blendMode?: 'normal' | 'multiply' | 'screen' | 'overlay';
}

type LayerType =
  | 'body_base'        // Base body shape
  | 'body_shadow'      // Body shading
  | 'head_base'        // Head shape
  | 'hair_back'        // Hair behind head
  | 'hair_front'       // Hair over face
  | 'hair_strands'     // Individual strands (physics)
  | 'face_base'        // Face base (skin)
  | 'eyes'             // Eye whites + iris + pupil + highlights
  | 'eyebrows'         // Eyebrows (expressive)
  | 'mouth'            // Mouth shapes (lip-sync)
  | 'nose'             // Nose
  | 'blush'            // Cheek blush
  | 'outfit_base'      // Main outfit
  | 'outfit_details'   // Collar, bow, buttons
  | 'accessory_head'   // Hair clips, horns, ears
  | 'accessory_face'   // Glasses, mask
  | 'accessory_body'   // Wings, tail, cape
  | 'accessory_back'   // Backpack, cape back
  | 'effect_sparkle'   // Sparkle particles
  | 'effect_sweat'     // Sweat drops
  | 'effect_tears'     // Tears
  | 'effect_aura';     // Glow aura

interface FrameSequence {
  frames: string[];           // SVG strings per frame
  frameRate: number;          // FPS
  loop: boolean;
  pingPong?: boolean;         // forward then reverse
  triggers?: Record<string, number>; // named frame indices
}

interface LayerPhysics {
  type: 'spring' | 'pendulum' | 'cloth' | 'rigid';
  stiffness: number;
  damping: number;
  mass: number;
  gravity?: number;
  anchorPoint: { x: number; y: number }; // relative to layer
  constraints?: PhysicsConstraint[];
}
```

### 3.2 Character Definition v2

```typescript
interface CharacterDefinitionV2 {
  id: string;
  name: string;
  viewBox: string;              // e.g., "0 0 200 200"
  defaultSize: 'small' | 'medium' | 'large';
  layers: CharacterLayer[];
  
  // Expression overrides (mood -> layer frame mapping)
  expressions: Record<MascotMood, ExpressionOverride>;
  
  // Animation state -> layer frame mapping
  animations: Record<AnimationStateType, AnimationOverride>;
  
  // Lip-sync visemes (mouth shapes for phonemes)
  visemes: Record<VisemeId, string>; // SVG for mouth layer
  
  // Physics bone hierarchy (for hair/cloth)
  bones: BoneDefinition[];
  
  // Sound mapping
  voicePackId: string;
  
  // Metadata
  author: string;
  version: string;
  unlockCondition?: UnlockCondition;
}

interface ExpressionOverride {
  // Layer ID -> frame key
  [layerId: string]: string;
}

interface AnimationOverride {
  // Layer ID -> frame key OR frame sequence ID
  [layerId: string]: string | { sequence: string; speed: number };
}

type VisemeId = 
  | 'sil'    // silence
  | 'PP'     // P, B, M
  | 'FF'     // F, V
  | 'TH'     // Th
  | 'DD'     // T, D, N, L, S, Z
  | 'kk'     // K, G, Ng
  | 'CH'     // Ch, J, Sh
  | 'SS'     // S, Z (sharp)
  | 'nn'     // N, M (nasal)
  | 'RR'     // R
  | 'aa'     // A, a
  | 'EE'     // I, i
  | 'EH'     // E, e
  | 'OH'     // O, o
  | 'OU';    // U, u
```

### 3.3 Layer Renderer (React Component)

```tsx
// MascotDisplayV2.tsx
interface MascotDisplayV2Props {
  character: CharacterDefinitionV2;
  animationState: AnimationState;
  physicsState: PhysicsState;
  size: MascotConfig['size'];
  opacity: number;
  flipped: boolean;
  mood: MascotMood;
  viseme?: VisemeId;           // Current lip-sync viseme
  eyeState?: EyeState;         // blink, look direction
}

export function MascotDisplayV2(props: MascotDisplayV2Props) {
  const { character, animationState, physicsState, flipped, mood, viseme, eyeState } = props;
  
  // Resolve frame for each layer
  const layerFrames = useMemo(() => resolveLayerFrames(character, {
    animation: animationState.current,
    mood,
    viseme,
    eyeState,
    physics: physicsState,
  }), [character, animationState, mood, viseme, eyeState, physicsState]);

  return (
    <svg 
      viewBox={character.viewBox} 
      className={`mascot-svg ${flipped ? 'flipped' : ''}`}
      style={{ opacity: props.opacity / 100 }}
    >
      <defs>
        {/* Dynamic gradients, filters, clipPaths */}
        {character.layers.map(layer => layer.clipPath && (
          <clipPath key={layer.id} id={`clip-${layer.id}`}>
            <path d={layer.clipPath} />
          </clipPath>
        ))}
      </defs>
      
      {character.layers
        .sort((a, b) => a.zIndex - b.zIndex)
        .map(layer => {
          const frame = layerFrames[layer.id];
          if (!frame) return null;
          
          const transform = calculateLayerTransform(layer, physicsState, flipped);
          
          return (
            <g 
              key={layer.id}
              className={`mascot-layer mascot-layer-${layer.type}`}
              style={{
                transform,
                transformOrigin: `${layer.anchor?.x * 100}% ${layer.anchor?.y * 100}%`,
                clipPath: layer.clipPath ? `url(#clip-${layer.id})` : undefined,
                mixBlendMode: layer.blendMode,
              }}
            >
              {frame}
            </g>
          );
        })}
    </svg>
  );
}
```

### 3.4 Frame Resolution Logic

```typescript
function resolveLayerFrames(
  character: CharacterDefinitionV2,
  context: FrameContext
): Record<string, string> {
  const frames: Record<string, string> = {};
  
  for (const layer of character.layers) {
    let frameKey: string | undefined;
    
    // 1. Expression override (mood) - highest priority for face layers
    if (layer.type.match(/face|eyes|eyebrows|mouth|blush/)) {
      const expr = character.expressions[context.mood];
      if (expr?.[layer.id]) {
        frameKey = expr[layer.id];
      }
    }
    
    // 2. Animation override
    if (!frameKey) {
      const anim = character.animations[context.animation];
      if (anim?.[layer.id]) {
        const override = anim[layer.id];
        frameKey = typeof override === 'string' ? override : override.sequence;
      }
    }
    
    // 3. Viseme override (mouth only)
    if (!frameKey && layer.type === 'mouth' && context.viseme) {
      frameKey = character.visemes[context.viseme];
    }
    
    // 4. Eye state override
    if (!frameKey && layer.type === 'eyes' && context.eyeState) {
      frameKey = `eyes_${context.eyeState.type}`; // blink, look_left, etc.
    }
    
    // 5. Physics-driven (hair, cloth)
    if (!frameKey && layer.physics) {
      frameKey = computePhysicsFrame(layer, context.physics);
    }
    
    // 6. Default frame
    if (!frameKey) {
      frameKey = layer.frames.default || layer.frames.idle || Object.values(layer.frames)[0];
    }
    
    // Resolve frame sequence if needed
    frames[layer.id] = resolveFrameSequence(character, layer, frameKey, context);
  }
  
  return frames;
}
```

### 3.5 Required Frames per Character (Minimum)

| Layer Type | Frames Needed | Purpose |
|------------|---------------|---------|
| `hair_back` | 4 (idle, wind, bounce, stretch) | Hair physics |
| `hair_front` | 4 (idle, wind, bounce, stretch) | Hair physics |
| `hair_strands` | 8 (4 per strand × 2 strands) | Individual strand physics |
| `eyes` | 12 (open, half, closed × 4 directions + blink frames) | Blink, look, expressions |
| `eyebrows` | 8 (neutral, up, down, worried, angry × 2 sides) | Expression |
| `mouth` | 16 (15 visemes + neutral) | Lip-sync |
| `blush` | 3 (none, light, heavy) | Embarrassment |
| `outfit_details` | 4 (idle, bounce, stretch, wind) | Cloth physics |
| `accessory_head` | 4 (idle, bounce, tilt, spin) | Accessory physics |
| `effect_sparkle` | 6 (particle frames) | Idle sparkle |
| `effect_sweat` | 4 (drop formation) | Anxiety |
| `effect_tears` | 4 (well up, fall) | Sadness |
| **Total unique frames** | **~75-90 per character** | |

### 3.6 Micro-Animations (Autonomous)

```typescript
interface MicroAnimation {
  id: string;
  layerIds: string[];
  trigger: MicroTrigger;
  sequence: MicroFrame[];
  probability: number;      // per second
  cooldown: number;         // ms
  conditions?: DialogCondition[];
}

type MicroTrigger = 
  | 'idle'              // Random during idle
  | 'breathing'         // Continuous subtle
  | 'blink'             // Periodic (3-5s)
  | 'look_around'       // Random gaze shift
  | 'weight_shift'      // Subtle body sway
  | 'tail_sway'         // If character has tail
  | 'ear_twitch';       // If character has ears

interface MicroFrame {
  layerId: string;
  frame: string;           // Frame key
  duration: number;        // ms
  easing?: EasingFunction;
}

// Default micro-animations (applied to all characters with matching layers)
const DEFAULT_MICRO_ANIMATIONS: MicroAnimation[] = [
  {
    id: 'breathing',
    layerIds: ['body_base', 'head_base', 'outfit_base'],
    trigger: 'breathing',
    probability: 1, // continuous
    cooldown: 0,
    sequence: [
      { layerId: 'body_base', frame: 'breath_in', duration: 2000, easing: 'easeInOut' },
      { layerId: 'body_base', frame: 'breath_out', duration: 2500, easing: 'easeInOut' },
      { layerId: 'head_base', frame: 'breath_in', duration: 2000, easing: 'easeInOut' },
      { layerId: 'head_base', frame: 'breath_out', duration: 2500, easing: 'easeInOut' },
    ],
  },
  {
    id: 'blink',
    layerIds: ['eyes'],
    trigger: 'blink',
    probability: 0.25, // ~every 4s
    cooldown: 2000,
    sequence: [
      { layerId: 'eyes', frame: 'blink_1', duration: 50 },
      { layerId: 'eyes', frame: 'blink_2', duration: 50 },
      { layerId: 'eyes', frame: 'blink_3', duration: 50 },
      { layerId: 'eyes', frame: 'open', duration: 100 },
    ],
  },
  {
    id: 'look_around',
    layerIds: ['eyes', 'eyebrows', 'head_base'],
    trigger: 'look_around',
    probability: 0.1,
    cooldown: 8000,
    sequence: [
      { layerId: 'eyes', frame: 'look_left', duration: 100 },
      { layerId: 'eyes', frame: 'look_left', duration: 2000 },
      { layerId: 'eyes', frame: 'look_center', duration: 100 },
      { layerId: 'eyes', frame: 'look_right', duration: 100 },
      { layerId: 'eyes', frame: 'look_right', duration: 2000 },
      { layerId: 'eyes', frame: 'look_center', duration: 100 },
    ],
  },
];
```

---

## 4. Integration: Dialog + Voice + Animation Sync

### 4.1 Speech Event Pipeline

```typescript
interface SpeechEvent {
  dialog: DialogEntry;
  characterId: string;
  startTime: number;
  estimatedDuration: number;    // ms
  visemeSequence: VisemeEvent[];
  emotionTags: EmotionTag[];
}

interface VisemeEvent {
  viseme: VisemeId;
  startTime: number;            // relative to speech start
  duration: number;
}

interface EmotionTag {
  emotion: MascotMood;
  startTime: number;
  duration: number;
  intensity: number;            // 0-1
}

// Pipeline: DialogEngine → SpeechScheduler → Animation/Voice sync
class SpeechPipeline {
  async speak(dialog: DialogEntry, context: MascotContext): Promise<void> {
    // 1. Generate viseme sequence from text (TTS or manual mapping)
    const visemes = this.textToVisemes(dialog.text, context.characterId);
    
    // 2. Generate emotion timeline
    const emotions = this.generateEmotionTimeline(dialog, visemes);
    
    // 3. Schedule animation states
    this.animationScheduler.schedule({
      baseState: dialog.animation || 'talk',
      emotionOverrides: emotions,
      visemeSequence: visemes,
    });
    
    // 4. Play voice
    if (dialog.sound) {
      this.soundManager.play(dialog.sound, { 
        delay: visemes[0]?.startTime || 0 
      });
    } else {
      // Auto-pick vocalization based on mood
      this.soundManager.playVocalization(dialog.mood, context.characterId);
    }
    
    // 5. Show speech bubble (existing)
    this.ui.showBubble(dialog.text, dialog.mood);
    
    // 6. Schedule cleanup
    setTimeout(() => {
      this.animationScheduler.release();
      this.ui.hideBubble();
    }, estimatedDuration);
  }
}
```

### 4.2 Text-to-Viseme (Simple Rule-Based)

```typescript
// Indonesian/Japanese phoneme approximation
const VISEME_MAP: Record<string, VisemeId> = {
  // Vowels
  'a': 'aa', 'A': 'aa',
  'i': 'EE', 'I': 'EE',
  'u': 'OU', 'U': 'OU',
  'e': 'EH', 'E': 'EH',
  'o': 'OH', 'O': 'OH',
  
  // Consonants
  'p': 'PP', 'b': 'PP', 'm': 'PP',
  'f': 'FF', 'v': 'FF',
  't': 'DD', 'd': 'DD', 'n': 'DD', 'l': 'DD', 's': 'DD', 'z': 'DD',
  'k': 'kk', 'g': 'kk', 'ng': 'kk',
  'c': 'CH', 'j': 'CH', 'sy': 'CH', 'sh': 'CH',
  'r': 'RR',
  
  // Japanese specific
  'ky': 'CH', 'gy': 'CH', 'ny': 'nn', 'hy': 'CH', 'my': 'PP', 'ry': 'RR',
  'tsu': 'CH', 'chi': 'CH', 'shi': 'CH',
};

function textToVisemes(text: string, lang: 'id' | 'jp' = 'id'): VisemeEvent[] {
  const visemes: VisemeEvent[] = [];
  let time = 0;
  const charDuration = 80; // ms per character average
  
  for (const char of text.toLowerCase()) {
    const viseme = VISEME_MAP[char] || 'sil';
    if (viseme !== 'sil' || visemes.length === 0 || visemes[visemes.length-1].viseme !== 'sil') {
      visemes.push({ viseme, startTime: time, duration: charDuration });
    } else {
      visemes[visemes.length-1].duration += charDuration;
    }
    time += charDuration;
  }
  
  // Add silence at end
  visemes.push({ viseme: 'sil', startTime: time, duration: 300 });
  
  return visemes;
}
```

---

## 5. Asset Production Pipeline

### 5.1 SVG Layer Creation Workflow

```
1. Design in Figma/Illustrator
   └── Organize layers by type (hair_back, eyes, mouth, etc.)
   └── Name layers with convention: {type}_{state}_{variant}
   
2. Export per layer per frame
   └── Script: split Figma file → individual SVGs
   └── Optimize: SVGO (remove metadata, minify paths)
   
3. Generate frame atlas JSON
   └── { layerId: { frameKey: svgString } }
   
4. Define physics bones
   └── Hair: 3-4 bones per strand (root → tip)
   └── Cloth: 2-3 bones per loose part
   
5. Record voice pack
   └── Voice actor per character
   └── 100+ short clips
   └── Process: normalize, compress to Opus 64kbps
   
6. Package
   └── character-{id}.json (definition + frames)
   └── voice-{id}-{lang}.json (sound manifest)
   └── Lazy-load chunks per character
```

### 5.2 File Structure (Proposed)

```
public/mascot/
├── characters/
│   ├── yh-anime-girl/
│   │   ├── definition.json
│   │   ├── frames/
│   │   │   ├── hair_back_idle.svg
│   │   │   ├── hair_back_wind.svg
│   │   │   ├── eyes_open.svg
│   │   │   ├── eyes_blink_1.svg
│   │   │   ├── mouth_aa.svg
│   │   │   ├── mouth_EE.svg
│   │   │   └── ... (70+ files)
│   │   └── physics.json
│   ├── yh-anime-boy/
│   └── yh-anime-chibi/
├── voice/
│   ├── yh-anime-girl-id.json
│   ├── yh-anime-girl-jp.json
│   ├── yh-anime-boy-id.json
│   └── ...
├── dialogs/
│   ├── index.json              # All dialog entries
│   ├── by-category/
│   └── by-character/
└── sfx/
    ├── bounce.webm
    ├── pop.webm
    └── ...
```

### 5.3 Loading Strategy

```typescript
// Lazy load character assets
async function loadCharacterAssets(characterId: string): Promise<CharacterAssets> {
  const [definition, frames, physics, voicePack] = await Promise.all([
    fetch(`/mascot/characters/${characterId}/definition.json`).then(r => r.json()),
    fetch(`/mascot/characters/${characterId}/frames.json`).then(r => r.json()), // atlas
    fetch(`/mascot/characters/${characterId}/physics.json`).then(r => r.json()),
    fetch(`/mascot/voice/${characterId}-id.json`).then(r => r.json()),
  ]);
  
  return { definition, frames, physics, voicePack };
}

// Preload next likely character
function preloadAdjacentCharacters(currentId: string): void {
  const allChars = ['yh-anime-girl', 'yh-anime-boy', 'yh-anime-chibi'];
  const next = allChars.find(c => c !== currentId);
  if (next) loadCharacterAssets(next).catch(() => {});
}
```

---

## 6. Settings & Customization Expansion

### 6.1 New Settings Tabs

```
Settings Panel Tabs:
├── 🎭 Character
│   ├── Character selector (6 chars)
│   ├── Name input
│   └── Unlock progress
├── 🎨 Appearance
│   ├── Color palette (Hair, Eyes, Skin, Outfit)
│   ├── Accessory slots (Head, Face, Body, Back, Pet)
│   ├── Effect toggles (Sparkle, Glow, Particles)
│   └── Outfit presets
├── 🔊 Audio
│   ├── Master volume
│   ├── Voice volume
│   ├── SFX volume
│   ├── Voice language (ID/JP/EN)
│   ├── Voice pitch variation
│   ├── Spatial audio toggle
│   └── Mute all
├── ⚙️ Behavior
│   ├── Activity level (Low/Med/High)
│   ├── Chattiness slider (0-100%)
│   ├── Personality profile selector
│   ├── Quiet mode
│   ├── Sleep schedule (auto quiet at night)
│   └── Interaction sensitivity
├── 🎮 Fun
│   ├── Mini-games toggle
│   ├── Achievement notifications
│   ├── Easter egg hints
│   └── Seasonal events
└── ♿ Accessibility
    ├── Reduced motion
    ├── High contrast
    ├── Speech bubble size
    ├── Text-to-speech for bubbles
    └── Keyboard navigation hints
```

---

## 7. Performance Budget (Enhanced)

| Metric | Current | Target | Strategy |
|--------|---------|--------|----------|
| Initial JS bundle (mascot) | ~40KB | < 60KB | Code-split: core, dialogs, voice, games |
| Character assets (1 char) | N/A | < 500KB | SVG atlas + lazy load |
| Voice pack (1 char, 1 lang) | N/A | < 2MB | Opus 64kbps, lazy load |
| Idle CPU (60fps) | ~2% | < 3% | CSS animations for breathing/blink, RAF only on interaction |
| Active CPU (drag+speak) | ~8% | < 10% | Web Worker for physics? |
| Memory (1 char loaded) | ~5MB | < 15MB | Dispose unused frames, reuse SVG nodes |
| Memory (3 chars + voice) | N/A | < 40MB | LRU cache, max 2 chars in memory |

---

## 8. Implementation Phases (Revised)

### Phase 1: Animation Foundation (Week 1-2)
- [ ] Refactor `CharacterDefinition` → v2 with layers
- [ ] Build `MascotDisplayV2` with layer rendering
- [ ] Implement `FrameResolver` + `AnimationOverride` system
- [ ] Create frame authoring tool (Figma → JSON pipeline)
- [ ] Produce frames for 3 existing chars (~75 frames each)
- [ ] Add micro-animations (breathing, blink, look-around)

### Phase 2: Dialog & Voice (Week 2-3)
- [ ] Build `DialogEngine` with 300+ entries
- [ ] Implement `SpeechPipeline` with viseme sync
- [ ] Build `MascotSoundManager` (Web Audio API)
- [ ] Record/produce voice packs for 3 chars (ID + JP)
- [ ] Integrate SFX (bounce, pop, whoosh, etc.)
- [ ] Add Audio settings tab

### Phase 3: Customization & Polish (Week 3-4)
- [ ] Color customization (HSL palette → SVG filter/tint)
- [ ] Accessory slot system
- [ ] Achievement system + notifications
- [ ] Personality profiles per character
- [ ] Learning/adaptation engine
- [ ] Settings panel rewrite (tabs)

### Phase 4: Advanced (Week 4+)
- [ ] Mini-games (4 games)
- [ ] 3 new characters (Neko, Kitsune, Mecha)
- [ ] Social features (visit, mood sync)
- [ ] Plugin API for mini-apps

---

## 9. Design Decisions Summary

| Decision | Choice | Rationale |
|----------|--------|-----------|
| **Rendering** | SVG layers (React) | Accessible, scalable, CSS-animatable, no Canvas context loss |
| **Frame format** | Inline SVG strings in JSON | Single file load, no CORS, easy to manipulate |
| **Animation** | CSS keyframes + manual frame swap | Zero-dep, performant, controllable |
| **Physics** | Extended spring (existing) + bone chains | Sufficient for hair/cloth, no heavy lib |
| **Voice** | Web Audio API + Opus | Browser-native, spatial audio, pitch control |
| **Visemes** | Rule-based (no TTS) | Lightweight, works offline, Indonesian/Japanese phonemes |
| **Dialog storage** | JSON manifest (lazy-loaded) | Versionable, translatable, no DB needed |
| **Customization** | CSS filters + SVG `use` references | Real-time, no re-render of full SVG |
| **State** | React Context + useReducer | Colocated, no extra deps, DevTools friendly |

---

## 10. Risk Mitigation

| Risk | Mitigation |
|------|------------|
| Asset size too large | Aggressive SVG optimization, Opus 48kbps, progressive loading |
| Voice recording quality | Use TTS (ElevenLabs/PlayHT) for prototype, hire VA for production |
| Lip-sync accuracy | Start with jaw-open/close only (3 visemes), expand later |
| Mobile performance | Reduce frame count, disable physics, CSS-only micro-animations |
| Accessibility | `prefers-reduced-motion` disables all but essential, screen reader announcements |
| Browser audio policy | Require user gesture first, show "Enable Sound" toast |

---

## 11. Next Actions (Immediate)

1. **Approve this design** → Confirm scope
2. **Create Figma template** for layer structure (naming convention, frame specs)
3. **Build frame authoring script** (Figma API → JSON atlas)
4. **Prototype MascotDisplayV2** with 1 character (Kanna) + 20 frames
5. **Record voice prototype** (TTS for 20 key vocalizations)
6. **Write DialogEngine** with 50 pilot dialogs
7. **Integration test** on mobile + desktop

---

*Document version: 2.0 | Focus: Dialog expansion, Voice effects, Multi-frame animation*