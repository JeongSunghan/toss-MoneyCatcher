Byte Lanterns Chiptune Loops
8 seamless retro chiptune background-music loops for games - OGG + WAV - CC0
by Sheetwise Studio

TRACKS
No  Title            BPM  Key       Bars  Length (s)  Samples  Feel / suggested use
01  Title Screen     112  C major      8    17.143    756000   bright pulse lead: title, main menu
02  Overworld Trail  120  G major      8    16.000    705600   bouncy lead + arpeggio: world map, field
03  Village Shop     100  F major      8    19.200    846720   thin pulse, walking bass: shop, town
04  Cave Echo         92  A minor      8    20.870    920348   echoing lead, no beat: cave, dungeon
05  Boss Rush        124  E minor      8    15.484    682839   driving bass + drums: boss, action
06  Puzzle Room      104  D major      8    18.462    814154   light echo + arpeggio: puzzle, menu
07  Night Market      96  D minor      8    20.000    882000   swung beat, wide pulse: night, stealth
08  Victory Lap      116  C major      8    16.552    729931   upbeat lead: win screen, credits

All files: 44.1 kHz, stereo. Each loop is 8 bars of 4/4 (a 4-bar phrase
played twice; the second pass adds a part). No reverb: the sound is dry,
like an old console.

SOUND
Pulse-wave leads (12.5 / 25 / 50 % width, some with slow width sweep),
a 4-bit stepped triangle bass, and noise-channel drums.

FILES
OGG/  Ogg Vorbis, small - use these in your game.
WAV/  16-bit PCM - for editing. Each WAV also has a "smpl" loop chunk that
      marks the whole file as one loop (some tools read it, most ignore it).

HOW TO LOOP
The loop point is the file itself: play the whole file and jump from the last
sample straight back to the first. There is no silence or fade at either end,
and notes that ring past the end are already folded into the start.
- Godot 4: select the .ogg in the FileSystem dock, Import tab, turn Loop on,
  click Reimport.
- Unity: AudioSource with Loop checked (OGG or WAV).
- GameMaker: audio_play_sound(snd, 0, true).
- HTML5 / Web Audio: AudioBufferSourceNode with loop = true (decode first).
  An HTML <audio loop> tag may leave a tiny gap in some browsers.
- Do not convert the loops to MP3: MP3 encoders add silence at the start and
  end, which breaks the seamless loop.

LICENSE
CC0 1.0 (public domain dedication). Use anywhere, including commercial
projects, no credit required. See LICENSE.txt.
If you want to credit: "Music: Byte Lanterns Chiptune Loops by Sheetwise Studio (CC0)".

HOW IT WAS MADE
Every sound is synthesized from pulse, triangle and noise waveforms in code.
No sound fonts, samples, recordings or generative audio models were used.
An AI coding assistant helped write that code and this text.
