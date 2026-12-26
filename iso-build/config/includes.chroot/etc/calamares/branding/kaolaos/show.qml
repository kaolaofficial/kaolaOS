import QtQuick 2.0
import calamares.slideshow 1.0

Presentation {
    id: presentation
    Timer {
        interval: 8000
        running: true
        repeat: true
        onTriggered: presentation.goToNextSlide()
    }
    Slide {
        Rectangle {
            anchors.fill: parent
            color: "#f8fafc"
            Column {
                anchors.centerIn: parent
                spacing: 14
                Text {
                    anchors.horizontalCenter: parent.horizontalCenter
                    text: "Đang cài đặt KaolaOS..."
                    font.pixelSize: 24
                    font.bold: true
                    color: "#20498B"
                }
                Text {
                    anchors.horizontalCenter: parent.horizontalCenter
                    text: "Hệ điều hành Linux tự chủ, tinh gọn & tối ưu cho Việt Nam"
                    font.pixelSize: 15
                    color: "#475569"
                }
            }
        }
    }
}
