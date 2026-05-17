# TODO: Update Image Prompting Rules

## Task
Update the Image Prompting event rules in events.html to reflect:
- 2 attempts (instead of 1) to generate the image
- 10 minutes per round for the 2 attempts

## File to Edit
- events.html

## Changes Required
In the `imagePrompting` section of `eventDetails` object:
- Line: "Participants will be given only <strong>1 chances</strong> to generate the image"
  Change to: "Participants will be given only <strong>2 chances</strong> to generate the image"

- Update related text about attempts to reflect "2 attempts"

## Status
- [ ] Update the Image Prompting rules in events.html
