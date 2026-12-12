package main

import (
	"bytes"
	"image"
	"testing"
)

func TestPartyInviteCropPixels(t *testing.T) {
	imgW, imgH, marginLeft, marginTop, windowH := partyInviteCropPixels(400, 200, 25, 0, 50, 100, 568)
	if imgW != 1136 || imgH != 568 || marginLeft != -284 || marginTop != 0 || windowH != 568 {
		t.Fatalf("crop pixels = %d %d %d %d %d", imgW, imgH, marginLeft, marginTop, windowH)
	}
}

func TestGIFHeaderSize(t *testing.T) {
	gif := []byte{
		0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0x01, 0x00, 0x02, 0x00, 0x80, 0x00, 0x00,
		0x00, 0x00, 0x00, 0xff, 0xff, 0xff, 0x21, 0xf9, 0x04, 0x01, 0x00, 0x00, 0x00,
		0x00, 0x2c, 0x00, 0x00, 0x00, 0x00, 0x01, 0x00, 0x02, 0x00, 0x00, 0x02, 0x02,
		0x44, 0x01, 0x00, 0x3b,
	}
	config, _, err := image.DecodeConfig(bytes.NewReader(gif))
	if err != nil {
		t.Fatal(err)
	}
	if config.Width != 1 || config.Height != 2 {
		t.Fatalf("gif size = %d x %d", config.Width, config.Height)
	}
}
