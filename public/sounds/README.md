# Sound Files Guide

## Required Sound Files

To complete the CORR simulator, add the following sound files to `public/sounds/`:

### Alarm Sounds
- `critical-alarm.mp3` - High-priority alarm sound (continuous beeping)
- `warning-alarm.mp3` - Medium-priority alarm sound (intermittent beeping)
- `caution-alarm.mp3` - Low-priority alarm sound (single beep)

### Equipment Operation Sounds
- `equipment-start.mp3` - Motor/pump startup sound
- `equipment-stop.mp3` - Motor/pump shutdown sound
- `success.mp3` - Operation successful confirmation

## Where to Get Sounds

### Free Resources:
1. **Freesound.org** - Search for "alarm", "beep", "motor start"
2. **Zapsplat.com** - Industrial sounds section
3. **BBC Sound Effects** - Free for educational use

### Recommended Search Terms:
- "ship alarm"
- "industrial beep"
- "motor startup"
- "pump running"
- "success chime"

## File Format
- Format: MP3
- Sample Rate: 44.1 kHz
- Bit Rate: 128 kbps minimum
- Duration: 1-3 seconds for effects, 3-5 seconds for alarms

## Installation
1. Download sound files
2. Place in `public/sounds/` directory
3. Rename to match the filenames above
4. Restart the development server

The sound system is already integrated and will automatically play these files when:
- Equipment starts/stops
- Alarms trigger
- Operations succeed/fail
