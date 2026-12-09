# PLUGIN MANUAL FOR GRAIN MORPH WEB APP
## All the following documentation provides step by step instructions for use

### Getting Set Up
To begin you will need to create a [Google Flow Music Account](https://www.flowmusic.app/). 
You will also need to sign in to your Google Flow Music Account.

### Next Steps
When everything is set up you should go to [Grain Morph](https://grain-morph.netlify.app/)

You will be greeted with a page like this:
![Grain Morph Landing Page](image.png)

Click **`Launch App`**

you should then see a page like this:
![Grain Morph](image-1.png)

### Changing the Sounds
You should see 2 sound prompt boxes, these are buffer A and buffer B, just type a new prompt of what sound you wish to blend with the other sound. for example Prompt A: "a crackling fire place in a wooden cabin" mixed with prompt B which is: "glass harmonica playing a minor chord".

Next, click **`"Mix"`**

The intelligent sound generation module will generate your chosen sounds and will blend them together ready for use with the XY Pad below.

### Using The XY Pad
To change the sound you are outputting simply click and drag the small circle around the XY Pad to get different effects.



### Automating the Granular Mix
To automate the granular mix, just hit the **`automate`** button
To change the number of seconds between each randomisation please enter the number of seconds you desire into the area that says **Every 3 S**.

### Freeze Control
Freeze locks the grain playhead onto your exact Y-axis slice with zero position jitter so you can sustain a steady harmonic drone from either buffer.

## Grain & Space Tab

### Changing the Grain Density
To change the Grain Density, use the Grain Density slider **`(Blue Slider)`** at the bottom of the XY Pad, this changes how your thick or thin a sound plays.

### Changing the Thermal Drift
To change the Thermal Drift, use the Thermal Drift slider **`(Yellow Slider)`** at the bottom of the XY Pad, this changes how far away the sounds are that are played from the source.

### Reverse Grain Slider
Reverse Grain sets the probability **`(0–100%)`** that each spawned grain plays backward from a pre-reversed copy of the audio for tape-reversed swells.

### Shimmer Reverb
Shimmer Reverb feeds a stereo convolution tail with high-shelf air and octave-up shimmer grains to melt transitions together.

## Filter & LFO Tab

### State Variable Filter
The state variable filter module has several settings, first of all there is the mode which can be set to `OFF`, `HP` or `LP`.
Next there is the `cut-off` and `resonance` sliders, use this to control the cut-off and resonance of the filter.

### LFO Modulator
The LFO Modulator module also has several settings, first of all there is the mode which can be set to `OFF`, `Morph X`, `Density`, `Drift` and `Cutoff`

## Pitch & MIDI Tab

### Midi / QWERTY Pitch Tracking
MIDI / QWERTY Pitch Tracking (`hardware MIDI`, `Z–M/ Q–I keys`, or the `C4–C5 key strip`) with Pitch Quantize scale locks.

### Pitch Quantize
Pitch Quantize snaps Thermal Drift's random pitch scatter onto musical intervals **`(Minor, Pentatonic, or Fifths)`** instead of free chromatic detuning.

### Recording and Saving a WAV File
To Record a WAV File, simply hit the **`record`** button and it should **`start`** recording to a WAV File.
To Stop recording the WAV File, hit **`record`** again and it will **`stop`** the recording and allow you to save the WAV file to your documents or downloads folder or wherever you want to save it.

### Status Colours
When Grain Morph is ready for you to create your first blend of sounds, it will show a **Yellow** **`On Standby`** text.
When Grain Morph is processing the sounds you want to create, it will show a **blue** **`Synthesising Sound`** text.
When Grain Morph has finished processing these sounds, it will show a **green** **`Ready`** text.

### Colour Schemes - Dark, Obsidian and Light Modes
The toggle in the top header allows you to switch colour schemes from Dark Mode to Obsidian Mode to Light Mode, it is a 3-way toggle.

