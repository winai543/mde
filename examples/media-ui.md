# MDE UI Media

## Audio

:::: audio {id=sample-audio title="Test audio tone" src="./media/pulse.mp3" type="audio/mpeg" lang=en}
::: source {src="./media/pulse.ogg" type="audio/ogg"}
:::
This clip plays two short pulses and ends after about 2.5 seconds.
::::

## Video and captions

:::: video {id=sample-video src="./media/preview.mp4" type="video/mp4" poster="./brand/mde-ui.webp" title="MDE UI video sample" caption="Turn on CC to read the test audio captions" lang=en}
::: source {src="./media/preview.webm" type="video/webm"}
:::
::: track {src="./media/preview.vtt" kind=captions srclang=en label="English" default=true}
:::
::::

## Pictures and gallery

::::: gallery {id=sample-gallery title="Sample images" lang=en wrap=true}
![Mountain lake](./lake.svg)

:::: picture {id=sample-picture src="./lake.svg" alt="Responsive viewport image" caption="Shows the lake on narrow screens and the mascot on wide screens" lang=en}
::: source {src="./brand/mde-ui.webp" type="image/webp" media="(min-width: 800px)"}
:::
::::
:::::

## Embedded media

::: embed {id=sample-embed src="./media/embed.html" title="Embedded media example" lang=en ratio=3:1}
:::

## File attachment

::: file {src="./media/preview.vtt" title="Video captions" caption="WebVTT" download="mde-preview.vtt" lang=en}
:::
