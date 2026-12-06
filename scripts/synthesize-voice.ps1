$ErrorActionPreference = 'Stop'

$projectRoot = Split-Path -Parent $PSScriptRoot
$voiceText = Get-Content -Raw -Encoding UTF8 -LiteralPath (Join-Path $projectRoot 'content/grade-1-first-term/fishing-voice.json') | ConvertFrom-Json
$audioDirectory = Join-Path $projectRoot 'assets/grade-1-first-term/fishing/audio'
$waveDirectory = Join-Path $projectRoot '.tmp/synthesize-voice'
$encoder = (Get-Command ffmpeg.exe).Source

New-Item -ItemType Directory -Path $audioDirectory, $waveDirectory -Force | Out-Null
Add-Type -AssemblyName System.Speech
$speaker = New-Object System.Speech.Synthesis.SpeechSynthesizer
try {
    $speaker.SelectVoice('Microsoft Huihui Desktop')
    if ($speaker.Voice.Culture.Name -ne 'zh-CN') { throw 'A Simplified Chinese voice is required.' }
    $speaker.Rate = -2
    foreach ($line in $voiceText.PSObject.Properties) {
        $wave = Join-Path $waveDirectory ($line.Name + '.wav')
        $mp3 = Join-Path $audioDirectory ($line.Name + '.mp3')
        $speaker.SetOutputToWaveFile($wave)
        $speaker.Speak($line.Value)
        $speaker.SetOutputToNull()
        & $encoder -hide_banner -loglevel error -y -i $wave -codec:a libmp3lame -q:a 4 $mp3
        if ($LASTEXITCODE -ne 0) { throw "Could not encode $mp3" }
    }
} finally {
    $speaker.Dispose()
}
